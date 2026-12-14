import { ArrowLeft, Bookmark, ChevronDown, ChevronUp, Flag, Heart, LayoutGrid, MapPin, MessageCircle, Play, Send, Share2, Trash2, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Feuille } from "../components/Feuille";
import { Porte } from "../components/Marque";
import { Signalement } from "../components/Signalement";
import { TYPES, type TypeBien } from "../data/annonces";
import { api, messageErreur } from "../lib/api";
import { useQuartiers } from "../lib/annonces";
import { useEtat } from "../lib/compte";
import { useFavoris } from "../lib/favoris";
import { fcfa } from "../lib/format";
import { compact, ilYa, ONGLETS, type Onglet, type Reel, type ReponseFil } from "../lib/reels";
import { useTitre } from "../lib/titre";
import "../styles/reels.css";

interface Commentaire { id: string; texte: string; date: string; auteur: string; moi: boolean }

// ----------------------------------------------------------------------------- Commentaires
function Commentaires({ reel, onChange, onFermer }: { reel: Reel; onChange: (n: number) => void; onFermer: () => void }) {
  const { compte } = useEtat();
  const [liste, setListe] = useState<Commentaire[] | null>(null);
  const [texte, setTexte] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  useEffect(() => {
    let vivant = true;
    api.get<{ items: Commentaire[] }>(`/reels/${reel.id}/commentaires`).then((r) => vivant && setListe(r.items)).catch((e) => vivant && (setErreur(messageErreur(e)), setListe([])));
    return () => { vivant = false; };
  }, [reel.id]);

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    if (!texte.trim() || envoi) return;
    setEnvoi(true);
    setErreur(null);
    try {
      const k = await api.post<Commentaire>(`/reels/${reel.id}/commentaires`, { texte });
      setListe((l) => [k, ...(l ?? [])]);
      onChange(1);
      setTexte("");
    } catch (er) {
      setErreur(messageErreur(er));
    } finally {
      setEnvoi(false);
    }
  }
  async function supprimer(id: string) {
    try {
      await api.del(`/commentaires-reels/${id}`);
      setListe((l) => (l ?? []).filter((x) => x.id !== id));
      onChange(-1);
    } catch (er) {
      setErreur(messageErreur(er));
    }
  }

  return (
    <Feuille titre="Commentaires" soustitre={`${reel.commentaires} sur ce reel`} onFermer={onFermer}>
      <div className="reel-com">
        {liste === null && <p className="gris" role="status">Chargement…</p>}
        {liste?.length === 0 && <p className="gris">Pas encore de commentaire. Posez votre question sur le logement : l'agent vous répond.</p>}
        <ul className="reel-com__liste">
          {liste?.map((k) => (
            <li key={k.id} className="reel-com__item">
              <span className="reel-com__initiale" aria-hidden="true">{k.auteur[0]}</span>
              <div>
                <p className="reel-com__tete"><strong>{k.auteur}</strong> <span className="gris petit">{ilYa(k.date)}</span></p>
                <p>{k.texte}</p>
              </div>
              {k.moi && (
                <button type="button" className="btn-icone" aria-label="Supprimer mon commentaire" onClick={() => supprimer(k.id)}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
        {erreur && <div className="bandeau bandeau--erreur" role="alert">{erreur}</div>}
        {compte ? (
          <form className="reel-com__form" onSubmit={envoyer}>
            <label htmlFor="reel-com" className="sr-only">Votre commentaire</label>
            <input id="reel-com" value={texte} maxLength={300} onChange={(e) => setTexte(e.target.value)} placeholder="Ajouter un commentaire…" autoComplete="off" />
            <button type="submit" className="btn btn--principal" disabled={!texte.trim() || envoi} aria-label="Envoyer">
              <Send size={18} aria-hidden="true" />
            </button>
          </form>
        ) : (
          <Link className="btn btn--principal btn--bloc" to={`/connexion?retour=/reels/${reel.id}`}>Se connecter pour commenter</Link>
        )}
      </div>
    </Feuille>
  );
}

// ----------------------------------------------------------------------------- Un reel
interface PropsReel {
  reel: Reel;
  actif: boolean;
  proche: boolean;
  muet: boolean;
  onMuet: () => void;
  onAimer: (r: Reel) => void;
  onCommenter: (r: Reel) => void;
  onSignaler: (r: Reel) => void;
  onPartager: (r: Reel) => void;
}

function UnReel({ reel, actif, proche, muet, onMuet, onAimer, onCommenter, onSignaler, onPartager }: PropsReel) {
  const video = useRef<HTMLVideoElement>(null);
  const barre = useRef<HTMLSpanElement>(null);
  const [enPause, setEnPause] = useState(false);
  const [pret, setPret] = useState(false);
  const [coeur, setCoeur] = useState(0);
  const [echec, setEchec] = useState(false);
  const dernierTap = useRef(0);
  const minuteur = useRef<number | undefined>(undefined);
  const { estFavori, basculer } = useFavoris();
  const a = reel.annonce;

  // Lecture : seulement le reel visible. Les autres sont arrêtés et remis au début.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (actif && !enPause) {
      v.play().catch(() => {
        // Le navigateur refuse parfois le son sans geste de la personne : on relance en muet.
        v.muted = true;
        v.play().catch(() => setEchec(true));
      });
    } else {
      v.pause();
      if (!actif) { try { v.currentTime = 0; } catch { /* vidéo pas encore chargée */ } }
    }
  }, [actif, enPause, proche]);
  useEffect(() => { if (!actif) setEnPause(false); }, [actif]);
  useEffect(() => { if (video.current) video.current.muted = muet; }, [muet, proche]);

  function toucher() {
    const maintenant = Date.now();
    if (maintenant - dernierTap.current < 300) {
      window.clearTimeout(minuteur.current);
      dernierTap.current = 0;
      if (!reel.aime) onAimer(reel);
      setCoeur((c) => c + 1);
      return;
    }
    dernierTap.current = maintenant;
    minuteur.current = window.setTimeout(() => setEnPause((p) => !p), 260);
  }
  useEffect(() => () => window.clearTimeout(minuteur.current), []);

  return (
    <section className="reel" data-id={reel.id} aria-label={`Reel ${reel.ref}${a ? ` — ${TYPES[a.type as TypeBien] ?? a.type} à ${a.quartier}` : ""}`}>
      <div className="reel__cadre">
        {reel.affiche && <img className={`reel__affiche${pret ? " reel__affiche--cache" : ""}`} src={reel.affiche} alt="" />}
        {proche && (
          <video
            ref={video}
            className="reel__video"
            src={reel.video}
            poster={reel.affiche}
            loop
            muted={muet}
            playsInline
            preload={actif ? "auto" : "metadata"}
            onPlaying={() => setPret(true)}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (barre.current && v.duration) barre.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
            }}
            onError={() => setEchec(true)}
          />
        )}
        <button type="button" className="reel__toucher" onClick={toucher} aria-label={enPause ? "Reprendre la lecture" : "Mettre en pause (double appui pour aimer)"} />
        {(enPause || echec) && (
          <span className="reel__etat" aria-hidden="true">
            {echec ? "Vidéo indisponible" : <Play size={44} fill="currentColor" />}
          </span>
        )}
        {coeur > 0 && <span key={coeur} className="reel__coeur" aria-hidden="true"><Heart size={96} fill="currentColor" /></span>}
        <span className="reel__progres" aria-hidden="true"><span ref={barre} /></span>

        <div className="reel__bas">
          <div className="reel__texte">
            <p className="reel__auteur">
              <span className="reel__pastille" aria-hidden="true"><Porte taille={18} battant="#fff" /></span>
              <strong>{reel.auteur}</strong>
              <span className="reel__ilya">Agent Xwé Tché · {ilYa(reel.publieLe)}</span>
            </p>
            {reel.legende && <p className="reel__legende">{reel.legende}</p>}
            {reel.motsCles.length > 0 && <p className="reel__tags">{reel.motsCles.map((m) => <span key={m}>#{m}</span>)}</p>}
            {a && (
              <Link to={`/annonce/${a.slug}`} className="reel__annonce">
                <span className="reel__annonce-info">
                  <strong>{TYPES[a.type as TypeBien] ?? a.type}{a.quartier ? ` · ${a.quartier}` : ""}</strong>
                  <span><MapPin size={13} aria-hidden="true" /> {a.ville} · {fcfa(a.loyer)}/mois</span>
                </span>
                <span className="reel__annonce-cta">Voir l'annonce</span>
              </Link>
            )}
          </div>
        </div>

        <div className="reel__actions" role="group" aria-label="Actions">
          <button type="button" className={`reel__bouton${reel.aime ? " reel__bouton--actif" : ""}`} onClick={() => onAimer(reel)} aria-pressed={reel.aime} aria-label={`${reel.aime ? "Ne plus aimer" : "Aimer"} (${reel.likes})`}>
            <Heart size={28} fill={reel.aime ? "currentColor" : "none"} aria-hidden="true" /><span>{compact(reel.likes)}</span>
          </button>
          <button type="button" className="reel__bouton" onClick={() => onCommenter(reel)} aria-label={`Commentaires (${reel.commentaires})`}>
            <MessageCircle size={28} aria-hidden="true" /><span>{compact(reel.commentaires)}</span>
          </button>
          {a && (
            <button type="button" className={`reel__bouton${estFavori(a.ref) ? " reel__bouton--actif" : ""}`} onClick={() => basculer(a.ref)} aria-pressed={estFavori(a.ref)} aria-label={estFavori(a.ref) ? "Retirer des favoris" : "Enregistrer le logement en favori"}>
              <Bookmark size={28} fill={estFavori(a.ref) ? "currentColor" : "none"} aria-hidden="true" /><span>{estFavori(a.ref) ? "Gardé" : "Garder"}</span>
            </button>
          )}
          <button type="button" className="reel__bouton" onClick={() => onPartager(reel)} aria-label="Partager">
            <Share2 size={26} aria-hidden="true" /><span>{compact(reel.partages)}</span>
          </button>
          <button type="button" className="reel__bouton" onClick={() => onSignaler(reel)} aria-label="Signaler ce reel">
            <Flag size={24} aria-hidden="true" /><span>Signaler</span>
          </button>
          <button type="button" className="reel__bouton reel__bouton--discret" onClick={onMuet} aria-pressed={!muet} aria-label={muet ? "Activer le son" : "Couper le son"}>
            {muet ? <VolumeX size={24} aria-hidden="true" /> : <Volume2 size={24} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </section>
  );
}

// ----------------------------------------------------------------------------- Le fil
export default function Reels() {
  const { id: idDemande } = useParams();
  const navigate = useNavigate();
  const { compte } = useEtat();
  useTitre("Reels : les logements en vidéo");
  const [onglet, setOnglet] = useState<Onglet>("pour-vous");
  const [ville, setVille] = useState("");
  const [items, setItems] = useState<Reel[]>([]);
  const [suivant, setSuivant] = useState<number | null>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "erreur" | "inactif">("chargement");
  const [actif, setActif] = useState(0);
  const [muet, setMuet] = useState(true);
  const [commentaires, setCommentaires] = useState<Reel | null>(null);
  const [signalement, setSignalement] = useState<Reel | null>(null);
  const [avis, setAvis] = useState<string | null>(null);
  const conteneur = useRef<HTMLDivElement>(null);
  const vues = useRef(new Set<string>());
  const chargeSuite = useRef(false);
  const quartiers = useQuartiers().donnees;
  const listeVilles = useMemo(() => [...new Map((quartiers ?? []).map((q) => [q.villeSlug, q.ville])).entries()], [quartiers]);

  const charger = useCallback(async (page: number, remplacer: boolean) => {
    const q = new URLSearchParams({ onglet, limite: "8", page: String(page) });
    if (ville) q.set("ville", ville);
    if (remplacer && idDemande) q.set("hors", idDemande);
    try {
      const r = await api.get<ReponseFil>(`/reels?${q}`);
      if (!r.actif) return setEtat("inactif");
      let debut: Reel[] = [];
      if (remplacer && idDemande) {
        try { debut = [await api.get<Reel>(`/reels/${idDemande}`)]; } catch { /* reel retiré : on affiche le fil */ }
      }
      setItems((l) => (remplacer ? [...debut, ...r.items] : [...l, ...r.items.filter((x) => !l.some((y) => y.id === x.id))]));
      setSuivant(r.suivant);
      setEtat("pret");
    } catch (e) {
      if (remplacer) { setEtat("erreur"); setAvis(messageErreur(e)); }
    }
  }, [onglet, ville, idDemande]);

  useEffect(() => {
    setEtat("chargement");
    setActif(0);
    conteneur.current?.scrollTo({ top: 0 });
    void charger(0, true);
  }, [charger]);

  // Reel visible = celui qui occupe l'écran à plus de 60 %.
  useEffect(() => {
    const racine = conteneur.current;
    if (!racine || !items.length) return;
    const obs = new IntersectionObserver((entrees) => {
      for (const e of entrees) if (e.isIntersecting && e.intersectionRatio >= 0.6) {
        const i = items.findIndex((x) => x.id === (e.target as HTMLElement).dataset.id);
        if (i >= 0) setActif(i);
      }
    }, { root: racine, threshold: [0.6] });
    racine.querySelectorAll(".reel").forEach((n) => obs.observe(n));
    return () => obs.disconnect();
  }, [items]);

  // Vue comptée après 1,5 s, et page suivante chargée quand on approche de la fin.
  useEffect(() => {
    const r = items[actif];
    if (!r) return;
    const t = window.setTimeout(() => {
      if (!vues.current.has(r.id)) { vues.current.add(r.id); void api.post(`/reels/${r.id}/vue`).catch(() => {}); }
    }, 1500);
    return () => window.clearTimeout(t);
  }, [actif, items, idDemande]);
  useEffect(() => {
    if (suivant !== null && actif >= items.length - 3 && !chargeSuite.current) {
      chargeSuite.current = true;
      void charger(suivant, false).finally(() => { chargeSuite.current = false; });
    }
  }, [actif, items.length, suivant, charger]);

  function aller(i: number) {
    const n = conteneur.current?.querySelectorAll(".reel")[Math.max(0, Math.min(items.length - 1, i))];
    n?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const aimer = useCallback(async (r: Reel) => {
    if (!compte) return navigate(`/connexion?retour=/reels/${r.id}`);
    const veut = !r.aime;
    const maj = (aime: boolean, likes: number) => setItems((l) => l.map((x) => (x.id === r.id ? { ...x, aime, likes } : x)));
    maj(veut, r.likes + (veut ? 1 : -1)); // affichage immédiat, corrigé par la réponse
    try {
      const rep = await api.post<{ aime: boolean; likes: number }>(`/reels/${r.id}/aimer`, { aime: veut });
      maj(rep.aime, rep.likes);
    } catch (e) {
      maj(r.aime, r.likes);
      setAvis(messageErreur(e));
    }
  }, [compte, navigate]);

  async function partager(r: Reel) {
    const lien = `${location.origin}/reels/${r.id}`;
    const texte = r.annonce ? `${TYPES[r.annonce.type as TypeBien] ?? r.annonce.type} à ${r.annonce.quartier} sur Xwé Tché` : "Un logement sur Xwé Tché";
    try {
      if (navigator.share) await navigator.share({ title: "Xwé Tché", text: texte, url: lien });
      else { await navigator.clipboard.writeText(lien); setAvis("Lien copié."); }
      void api.post(`/reels/${r.id}/partage`).catch(() => {});
      setItems((l) => l.map((x) => (x.id === r.id ? { ...x, partages: x.partages + 1 } : x)));
    } catch {
      // partage annulé par la personne
    }
  }

  useEffect(() => {
    if (!avis) return;
    const t = window.setTimeout(() => setAvis(null), 2600);
    return () => window.clearTimeout(t);
  }, [avis]);

  // Clavier (ordinateur) : ↑ ↓ ou k j pour changer de reel, m pour le son, l pour aimer.
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (commentaires || signalement || (e.target instanceof HTMLElement && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
      if (e.key === "ArrowDown" || e.key === "j") { e.preventDefault(); aller(actif + 1); }
      else if (e.key === "ArrowUp" || e.key === "k") { e.preventDefault(); aller(actif - 1); }
      else if (e.key === "m") setMuet((m) => !m);
      else if (e.key === "l" && items[actif]) void aimer(items[actif]);
      else if (e.key === " " && items[actif]) { e.preventDefault(); (document.querySelectorAll(".reel__toucher")[actif] as HTMLElement | undefined)?.click(); }
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  });

  return (
    <div className="reels">
      <header className="reels__haut">
        <Link to="/" className="reels__retour" aria-label="Retour au site"><ArrowLeft size={22} aria-hidden="true" /></Link>
        <nav className="reels__onglets" aria-label="Type de reels">
          {ONGLETS.map(([k, l]) => (
            <button key={k} type="button" className={`reels__onglet${onglet === k ? " reels__onglet--actif" : ""}`} aria-pressed={onglet === k} onClick={() => { setOnglet(k); if (idDemande) navigate("/reels", { replace: true }); }}>{l}</button>
          ))}
        </nav>
        <Link to="/louer" className="reels__liste" aria-label="Voir les annonces"><LayoutGrid size={20} aria-hidden="true" /><span>Annonces</span></Link>
      </header>
      {listeVilles.length > 1 && (
        <div className="reels__villes" role="group" aria-label="Filtrer par ville">
          <button type="button" className={`reels__ville${ville === "" ? " reels__ville--actif" : ""}`} aria-pressed={ville === ""} onClick={() => setVille("")}>Toutes les villes</button>
          {listeVilles.map(([slug, nom]) => (
            <button key={slug} type="button" className={`reels__ville${ville === slug ? " reels__ville--actif" : ""}`} aria-pressed={ville === slug} onClick={() => setVille(slug)}>{nom}</button>
          ))}
        </div>
      )}

      <div className="reels__fil" ref={conteneur} tabIndex={-1}>
        {items.map((r, i) => (
          <UnReel key={r.id} reel={r} actif={i === actif} proche={Math.abs(i - actif) <= 1} muet={muet} onMuet={() => setMuet((m) => !m)}
            onAimer={aimer} onCommenter={setCommentaires} onSignaler={setSignalement} onPartager={partager} />
        ))}
        {etat === "chargement" && <div className="reels__message" role="status"><span className="reels__rond" aria-hidden="true" />Chargement des reels…</div>}
        {etat === "pret" && items.length === 0 && (
          <div className="reels__message">
            <Porte taille={64} anime />
            <h1 className="h3">Pas encore de reel {ville ? "dans cette ville" : "ici"}</h1>
            <p>Nos agents publient leurs visites en vidéo. Revenez bientôt, ou parcourez les annonces.</p>
            <Link to="/louer" className="btn btn--principal">Voir les annonces</Link>
          </div>
        )}
        {etat === "inactif" && (
          <div className="reels__message">
            <h1 className="h3">Les reels sont en pause</h1>
            <p>Cette section est momentanément fermée.</p>
            <Link to="/louer" className="btn btn--principal">Voir les annonces</Link>
          </div>
        )}
        {etat === "erreur" && (
          <div className="reels__message" role="alert">
            <h1 className="h3">Impossible de charger les reels</h1>
            <p>{avis}</p>
            <button type="button" className="btn btn--principal" onClick={() => { setEtat("chargement"); void charger(0, true); }}>Réessayer</button>
          </div>
        )}
      </div>

      {items.length > 1 && (
        <div className="reels__fleches">
          <button type="button" className="btn-icone" aria-label="Reel précédent" disabled={actif === 0} onClick={() => aller(actif - 1)}><ChevronUp aria-hidden="true" /></button>
          <button type="button" className="btn-icone" aria-label="Reel suivant" disabled={actif >= items.length - 1} onClick={() => aller(actif + 1)}><ChevronDown aria-hidden="true" /></button>
        </div>
      )}
      {items.length > 0 && actif === 0 && <p className="reels__astuce" aria-hidden="true">Faites glisser vers le haut</p>}
      {avis && etat !== "erreur" && <div className="reels__avis" role="status">{avis}</div>}
      {commentaires && (
        <Commentaires reel={items.find((x) => x.id === commentaires.id) ?? commentaires} onFermer={() => setCommentaires(null)}
          onChange={(d) => setItems((l) => l.map((x) => (x.id === commentaires.id ? { ...x, commentaires: Math.max(0, x.commentaires + d) } : x)))} />
      )}
      {signalement && <Signalement reel={signalement} onFermer={() => setSignalement(null)} />}
    </div>
  );
}
