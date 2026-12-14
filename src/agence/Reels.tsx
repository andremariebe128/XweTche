import { Clapperboard, Eye, EyeOff, Flag, Heart, MessageCircle, Pencil, Share2, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Feuille } from "../components/Feuille";
import { Badge } from "../components/Statut";
import { api, messageErreur } from "../lib/api";
import { useMembre } from "../lib/agence";
import { compact, ilYa } from "../lib/reels";
import { PageBO } from "./ui";

interface ReelAgence {
  id: string; ref: string; legende: string; motsCles: string[]; statut: "publie" | "masque"; dureeS: number;
  vues: number; likes: number; commentaires: number; partages: number; publieLe: string; affiche?: string; video: string;
  auteur: string; annonce?: string; signalements: number; miens: boolean;
}
interface Studio {
  limites: { dureeMaxS: number; tailleMaxMo: number };
  televersement: "blob" | "local";
  peutModerer: boolean;
  annonces: { ref: string; titre: string; quartier: string; ville: string; type: string }[];
  reels: ReelAgence[];
}
interface Choix { fichier: File; url: string; dureeS: number; largeur: number; hauteur: number; affiche: Blob | null }

const FORMATS = ["video/mp4", "video/webm", "video/quicktime"];
const EXT: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
const mo = (o: number) => `${(o / 1048576).toFixed(1).replace(".", ",")} Mo`;

/** Lit la durée et les dimensions de la vidéo choisie, et en tire une image de couverture. */
function analyser(fichier: File): Promise<Choix> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fichier);
    const v = document.createElement("video");
    v.preload = "auto";
    v.muted = true;
    v.playsInline = true;
    let fini = false;
    const echec = (m: string) => { if (fini) return; fini = true; URL.revokeObjectURL(url); reject(new Error(m)); };
    const capturer = () => {
      if (fini) return;
      fini = true;
      window.clearTimeout(garde);
      const l = v.videoWidth, h = v.videoHeight;
      const c = document.createElement("canvas");
      const k = Math.min(1, 720 / Math.max(1, l));
      c.width = Math.max(1, Math.round(l * k)); c.height = Math.max(1, Math.round(h * k));
      c.getContext("2d")?.drawImage(v, 0, 0, c.width, c.height);
      // Sans image de couverture le reel se publie quand même : le fil affiche alors la première image de la vidéo.
      c.toBlob((blob) => resolve({ fichier, url, dureeS: Math.max(1, Math.round(v.duration)), largeur: l, hauteur: h, affiche: blob }), "image/jpeg", 0.82);
    };
    const garde = window.setTimeout(() => echec("La lecture de cette vidéo prend trop de temps. Essayez un fichier MP4 plus léger."), 12000);
    v.onerror = () => echec("Ce navigateur ne sait pas lire cette vidéo. Essayez un fichier MP4.");
    v.onloadedmetadata = () => {
      if (!Number.isFinite(v.duration) || v.duration <= 0) return echec("La durée de cette vidéo est illisible. Réenregistrez-la en MP4.");
      const cible = Math.min(1, v.duration / 2);
      if (cible > 0.05) v.currentTime = cible; // sinon on garde la toute première image
    };
    v.onseeked = capturer;
    v.onloadeddata = () => { if (v.currentTime === 0 && v.duration <= 0.1) capturer(); else if (v.currentTime === 0 && Math.min(1, v.duration / 2) <= 0.05) capturer(); };
    v.src = url;
  });
}

function envoyerLocal(fichier: File, progression: (p: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("PUT", "/api/agence/reels/televerser");
    x.setRequestHeader("content-type", fichier.type);
    x.upload.onprogress = (e) => e.lengthComputable && progression(e.loaded / e.total);
    x.onload = () => {
      try {
        const j = JSON.parse(x.responseText);
        if (x.status < 300) resolve(j.cle);
        else reject(new Error(j.erreur ?? "L'envoi a échoué."));
      } catch { reject(new Error("L'envoi a échoué.")); }
    };
    x.onerror = () => reject(new Error("Pas de connexion pour le moment. Réessayez."));
    x.send(fichier);
  });
}

function Publication({ studio, recharger }: { studio: Studio; recharger: () => void }) {
  const membre = useMembre();
  const entree = useRef<HTMLInputElement>(null);
  const [choix, setChoix] = useState<Choix | null>(null);
  const [legende, setLegende] = useState("");
  const [mots, setMots] = useState("");
  const [annonce, setAnnonce] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [progres, setProgres] = useState<number | null>(null);
  const [fait, setFait] = useState<string | null>(null);
  const { dureeMaxS, tailleMaxMo } = studio.limites;

  useEffect(() => () => { if (choix) URL.revokeObjectURL(choix.url); }, [choix]);

  async function choisir(f: File | undefined) {
    setErreur(null);
    setFait(null);
    if (!f) return;
    if (!FORMATS.includes(f.type)) return setErreur("Format non accepté. Choisissez une vidéo MP4, WebM ou MOV (iPhone).");
    if (f.size > tailleMaxMo * 1048576) return setErreur(`Cette vidéo pèse ${mo(f.size)} : la limite est de ${tailleMaxMo} Mo. Réduisez-la ou filmez en 1080p.`);
    try {
      const c = await analyser(f);
      if (c.dureeS > dureeMaxS) { URL.revokeObjectURL(c.url); return setErreur(`Cette vidéo dure ${c.dureeS} s : un reel dure ${dureeMaxS} s au maximum.`); }
      setChoix(c);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Vidéo illisible.");
    }
  }

  async function publier(e: React.FormEvent) {
    e.preventDefault();
    if (!choix || !membre || progres !== null) return;
    setErreur(null);
    setProgres(0);
    try {
      let cle: string;
      if (studio.televersement === "blob") {
        const { upload } = await import("@vercel/blob/client");
        const r = await upload(`reels/${membre.id}/${crypto.randomUUID()}.${EXT[choix.fichier.type]}`, choix.fichier, {
          access: "private", handleUploadUrl: "/api/agence/reels/jeton", multipart: true,
          onUploadProgress: (p) => setProgres(p.percentage / 100),
        });
        cle = r.pathname;
      } else {
        cle = await envoyerLocal(choix.fichier, setProgres);
      }
      let afficheCle: string | null = null;
      if (choix.affiche) {
        const f = new FormData();
        f.append("fichier", new File([choix.affiche], "affiche.jpg", { type: "image/jpeg" }));
        afficheCle = (await api.envoyer<{ cle: string }>("/agence/reels/affiche", f)).cle;
      }
      const r = await api.post<{ ref: string }>("/agence/reels", {
        videoCle: cle, videoType: choix.fichier.type, afficheCle, dureeS: choix.dureeS, largeur: choix.largeur, hauteur: choix.hauteur,
        legende, motsCles: mots.split(/[\s,]+/).filter(Boolean), annonceRef: annonce || null,
      });
      setFait(r.ref);
      setChoix(null); setLegende(""); setMots(""); setAnnonce("");
      if (entree.current) entree.current.value = "";
      recharger();
    } catch (er) {
      setErreur(messageErreur(er) === "Un problème est survenu. Réessayez dans un instant." && er instanceof Error ? er.message : messageErreur(er));
    } finally {
      setProgres(null);
    }
  }

  const vertical = choix ? choix.hauteur >= choix.largeur : true;
  return (
    <section className="carte reel-studio" aria-labelledby="nouveau-reel">
      <h2 id="nouveau-reel" className="h3"><Clapperboard size={20} aria-hidden="true" /> Publier un reel</h2>
      <p className="gris petit">Filmez en vertical, 15 à 45 secondes : entrée, pièces, cuisine, sanitaires. MP4 ou MOV (iPhone), {tailleMaxMo} Mo maximum, {dureeMaxS} s maximum.</p>
      {fait && <div className="bandeau bandeau--succes" role="status">Reel <strong className="mono">{fait}</strong> publié : il apparaît dès maintenant dans le fil des locataires.</div>}
      {erreur && <div className="bandeau bandeau--erreur" role="alert">{erreur}</div>}
      <form className="reel-studio__form" onSubmit={publier}>
        <div className="reel-studio__zone">
          {choix ? (
            <video src={choix.url} controls playsInline muted className="reel-studio__apercu" aria-label="Aperçu de la vidéo" />
          ) : (
            <label className="reel-studio__depot" htmlFor="reel-fichier">
              <Upload aria-hidden="true" />
              <strong>Choisir une vidéo</strong>
              <span className="gris petit">ou la déposer ici</span>
            </label>
          )}
          <input ref={entree} id="reel-fichier" className={choix ? "" : "sr-only"} type="file" accept={FORMATS.join(",")} onChange={(e) => void choisir(e.target.files?.[0])} disabled={progres !== null} />
          {choix && (
            <p className="petit gris">{choix.dureeS} s · {choix.largeur}×{choix.hauteur} · {mo(choix.fichier.size)}{!vertical && " · format paysage : le fil est vertical, la vidéo sera recadrée"}</p>
          )}
        </div>
        <div className="reel-studio__champs">
          <div className="champ">
            <label htmlFor="reel-annonce">Logement présenté <span className="gris">(recommandé)</span></label>
            <select id="reel-annonce" value={annonce} onChange={(e) => setAnnonce(e.target.value)}>
              <option value="">Aucun : visite générale</option>
              {studio.annonces.map((a) => <option key={a.ref} value={a.ref}>{a.ref} · {a.titre} ({a.quartier})</option>)}
            </select>
            <span className="aide">Le locataire peut ouvrir l'annonce et réserver une visite depuis le reel.</span>
          </div>
          <div className="champ">
            <label htmlFor="reel-legende">Légende</label>
            <textarea id="reel-legende" rows={3} maxLength={300} value={legende} onChange={(e) => setLegende(e.target.value)} placeholder="Ex. Studio carrelé à Fidjrossè, 3 min de la plage. Eau et courant inclus." />
            <span className="aide">{legende.length}/300</span>
          </div>
          <div className="champ">
            <label htmlFor="reel-mots">Mots-clés <span className="gris">(8 maximum)</span></label>
            <input id="reel-mots" value={mots} onChange={(e) => setMots(e.target.value)} placeholder="studio, cotonou, meuble" />
          </div>
          {progres !== null && (
            <div role="progressbar" aria-valuenow={Math.round(progres * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Envoi de la vidéo" className="reel-studio__barre">
              <span style={{ width: `${Math.round(progres * 100)}%` }} />
            </div>
          )}
          <button type="submit" className="btn btn--principal" disabled={!choix || progres !== null}>
            {progres !== null ? `Envoi en cours… ${Math.round(progres * 100)} %` : "Publier le reel"}
          </button>
        </div>
      </form>
    </section>
  );
}

function Edition({ reel, onFermer, recharger }: { reel: ReelAgence; onFermer: () => void; recharger: () => void }) {
  const [legende, setLegende] = useState(reel.legende);
  const [mots, setMots] = useState(reel.motsCles.join(", "));
  const [erreur, setErreur] = useState<string | null>(null);
  return (
    <Feuille titre="Modifier le reel" soustitre={<span className="mono">{reel.ref}</span>} onFermer={onFermer}>
      <form className="formulaire" onSubmit={async (e) => {
        e.preventDefault();
        try { await api.patch(`/agence/reels/${reel.id}`, { legende, motsCles: mots.split(/[\s,]+/).filter(Boolean) }); recharger(); onFermer(); }
        catch (er) { setErreur(messageErreur(er)); }
      }}>
        <div className="champ"><label htmlFor="ed-leg">Légende</label><textarea id="ed-leg" rows={4} maxLength={300} value={legende} onChange={(e) => setLegende(e.target.value)} /></div>
        <div className="champ"><label htmlFor="ed-mots">Mots-clés</label><input id="ed-mots" value={mots} onChange={(e) => setMots(e.target.value)} /></div>
        {erreur && <div className="bandeau bandeau--erreur" role="alert">{erreur}</div>}
        <button type="submit" className="btn btn--principal btn--bloc">Enregistrer</button>
      </form>
    </Feuille>
  );
}

export default function ReelsAgence() {
  const [studio, setStudio] = useState<Studio | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [edition, setEdition] = useState<ReelAgence | null>(null);
  const charger = useCallback(() => {
    api.get<Studio>("/agence/reels").then(setStudio).catch((e) => setErreur(messageErreur(e)));
  }, []);
  useEffect(charger, [charger]);

  async function agir(p: Promise<unknown>) {
    try { await p; charger(); } catch (e) { window.alert(messageErreur(e)); }
  }

  const totaux = studio?.reels.reduce((t, r) => ({ vues: t.vues + r.vues, likes: t.likes + r.likes, com: t.com + r.commentaires }), { vues: 0, likes: 0, com: 0 });
  return (
    <PageBO titre="Reels vidéo" intro="Courtes visites filmées, vues par les locataires dans un fil vertical. Publication immédiate : le support peut masquer ou retirer.">
      {erreur && <div className="bandeau bandeau--erreur" role="alert">{erreur}</div>}
      {!studio && !erreur && <p className="gris" role="status">Chargement…</p>}
      {studio && (
        <>
          {studio.televersement === "local" && (
            <div className="bandeau bandeau--info">Mode développement : les vidéos sont gardées sur ce serveur. En production, configurez Vercel Blob (BLOB_READ_WRITE_TOKEN).</div>
          )}
          {studio.reels.length > 0 && totaux && (
            <p className="petit gris reel-studio__total"><Eye size={14} aria-hidden="true" /> {compact(totaux.vues)} vues · <Heart size={14} aria-hidden="true" /> {compact(totaux.likes)} j'aime · <MessageCircle size={14} aria-hidden="true" /> {compact(totaux.com)} commentaires</p>
          )}
          <Publication studio={studio} recharger={charger} />
          <h2 className="h3" style={{ marginTop: "var(--s6)" }}>{studio.peutModerer ? "Tous les reels" : "Mes reels"} ({studio.reels.length})</h2>
          {studio.reels.length === 0 && <p className="gris">Aucun reel pour le moment. Publiez le premier ci-dessus.</p>}
          <ul className="reel-liste">
            {studio.reels.map((r) => (
              <li key={r.id} className={`carte reel-carte${r.statut === "masque" ? " reel-carte--masque" : ""}`}>
                <div className="reel-carte__vignette">
                  {r.affiche ? <img src={r.affiche} alt="" loading="lazy" /> : <Clapperboard aria-hidden="true" />}
                  <span className="reel-carte__duree mono">{r.dureeS} s</span>
                </div>
                <div className="reel-carte__corps">
                  <p className="reel-carte__tete">
                    <span className="mono">{r.ref}</span>
                    {r.statut === "masque" ? <Badge famille="neutre">Masqué</Badge> : <Badge famille="succes">En ligne</Badge>}
                    {r.signalements > 0 && <Badge famille="erreur"><Flag size={12} aria-hidden="true" /> {r.signalements} signalement{r.signalements > 1 ? "s" : ""}</Badge>}
                  </p>
                  <p className="reel-carte__legende">{r.legende || <span className="gris">Sans légende</span>}</p>
                  <p className="petit gris">{r.auteur} · {ilYa(r.publieLe)}{r.annonce && <> · annonce <span className="mono">{r.annonce}</span></>}</p>
                  <p className="reel-carte__stats petit">
                    <span><Eye size={14} aria-hidden="true" /> {compact(r.vues)}</span>
                    <span><Heart size={14} aria-hidden="true" /> {compact(r.likes)}</span>
                    <span><MessageCircle size={14} aria-hidden="true" /> {compact(r.commentaires)}</span>
                    <span><Share2 size={14} aria-hidden="true" /> {compact(r.partages)}</span>
                  </p>
                  <div className="reel-carte__actions">
                    {r.statut === "publie" && <Link className="btn btn--secondaire btn--petit" to={`/reels/${r.id}`} target="_blank">Voir</Link>}
                    <button type="button" className="btn btn--secondaire btn--petit" onClick={() => setEdition(r)}><Pencil size={14} aria-hidden="true" /> Modifier</button>
                    <button type="button" className="btn btn--secondaire btn--petit" onClick={() => void agir(api.patch(`/agence/reels/${r.id}`, { statut: r.statut === "publie" ? "masque" : "publie" }))}>
                      {r.statut === "publie" ? <><EyeOff size={14} aria-hidden="true" /> Masquer</> : <><Eye size={14} aria-hidden="true" /> Republier</>}
                    </button>
                    <button type="button" className="btn btn--secondaire btn--petit reel-carte__retirer" onClick={() => { if (window.confirm(`Retirer définitivement le reel ${r.ref} ? Il disparaît du site.`)) void agir(api.del(`/agence/reels/${r.id}`)); }}>
                      <Trash2 size={14} aria-hidden="true" /> Retirer
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {edition && <Edition reel={edition} onFermer={() => setEdition(null)} recharger={charger} />}
    </PageBO>
  );
}
