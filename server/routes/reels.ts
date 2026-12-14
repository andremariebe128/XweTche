import { z } from "zod";
import { exigerUtilisateur, membreCourant, utilisateurCourant } from "../auth.js";
import { sha256 } from "../crypto.js";
import { db, un } from "../db.js";
import { erreur, del, get, post, type Ctx } from "../http.js";
import { param, prenomInitiale } from "../referentiel.js";
import { lire } from "../storage.js";

// ---------------------------------------------------------------------------- Mise en forme
export function reelFront(r: any, aime = false) {
  return {
    id: r.id,
    ref: r.ref,
    video: `/api/reels/${r.id}/video`,
    affiche: r.a_affiche ? `/api/reels/${r.id}/affiche` : undefined,
    legende: r.legende,
    motsCles: r.mots_cles ?? [],
    dureeS: r.duree_s,
    largeur: r.largeur_px ?? undefined,
    hauteur: r.hauteur_px ?? undefined,
    publieLe: new Date(r.publie_le).toISOString(),
    vues: r.vues,
    likes: r.nb_likes,
    commentaires: r.nb_commentaires,
    partages: r.nb_partages,
    aime,
    auteur: r.auteur_nom,
    ville: r.ville ?? undefined,
    quartier: r.quartier ?? undefined,
    typeBien: r.type_bien ?? undefined,
    annonce: r.annonce_ref
      ? { ref: r.annonce_ref, slug: r.annonce_slug, type: r.annonce_type, quartier: r.annonce_quartier, ville: r.annonce_ville, loyer: r.annonce_loyer, statut: r.annonce_statut }
      : undefined,
  };
}

// Qui regarde : un compte, ou à défaut une empreinte anonyme (sert à ne compter qu'une vue par jour).
async function visiteur(c: Ctx) {
  const u = await utilisateurCourant(c);
  return { u, cle: u ? `u:${u.id}` : `a:${sha256(c.ip + "|" + (c.req.headers.get("user-agent") ?? "")).slice(0, 24)}` };
}

const UN_REEL = "SELECT * FROM v_reels_publics WHERE id = $1";
const estUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
async function reelPublie(id: string) {
  if (!estUuid(id)) throw erreur(404, "Ce reel n'existe plus.");
  const r = await un<any>(db, UN_REEL, [id]);
  if (!r) throw erreur(404, "Ce reel n'existe plus.");
  return r;
}

// ---------------------------------------------------------------------------- Fil
// Pour vous : le score de tendance, relevé pour les villes que la personne a mises en favori et pour les reels qu'elle n'a pas encore aimés.
// Tendances : ce qui a le plus d'engagement sur les 14 derniers jours. Récents : le plus récent d'abord.
get("/reels", async (c) => {
  const actif = await param<boolean>("reels_actifs", true);
  if (!actif) return { actif: false, items: [], suivant: null };
  const q = c.url.searchParams;
  const u = await utilisateurCourant(c);
  const onglet = ["pour-vous", "tendances", "recents"].includes(q.get("onglet") ?? "") ? q.get("onglet")! : "pour-vous";
  const limite = Math.min(20, Math.max(1, Number(q.get("limite") ?? 8)));
  const page = Math.max(0, Number(q.get("page") ?? 0));

  const val: unknown[] = [u?.id ?? null];
  const cond: string[] = [];
  const ajoute = (sql: string, v: unknown) => { val.push(v); cond.push(sql.replace("?", `$${val.length}`)); };
  if (q.get("ville")) ajoute("ville_slug = ?", q.get("ville"));
  if (q.get("type")) ajoute("type_bien = ?::type_bien", q.get("type"));
  if (q.get("annonce")) ajoute("annonce_ref = ?", q.get("annonce"));
  if (q.get("hors") && estUuid(q.get("hors")!)) ajoute("id <> ?::uuid", q.get("hors"));
  if (onglet === "tendances") cond.push("publie_le > now() - interval '14 days'");
  const where = cond.length ? `WHERE ${cond.join(" AND ")}` : "";

  const ordre = {
    "pour-vous": `score * (1 + CASE WHEN ville_slug IN (SELECT vp.ville_slug FROM favoris f JOIN v_annonces_publiques vp ON vp.id = f.annonce_id WHERE f.utilisateur_id = $1) THEN 0.6 ELSE 0 END)
                         * (CASE WHEN EXISTS (SELECT 1 FROM reel_likes l WHERE l.reel_id = v.id AND l.utilisateur_id = $1) THEN 0.7 ELSE 1 END) DESC, publie_le DESC`,
    tendances: "(nb_likes * 3 + nb_commentaires * 4 + nb_partages * 5 + vues) DESC, publie_le DESC",
    recents: "publie_le DESC",
  }[onglet];

  const r = await db.query<any>(
    `SELECT v.*, ($1::uuid IS NOT NULL AND EXISTS (SELECT 1 FROM reel_likes l WHERE l.reel_id = v.id AND l.utilisateur_id = $1)) AS aime
       FROM v_reels_publics v ${where} ORDER BY ${ordre}, id LIMIT ${limite + 1} OFFSET ${page * limite}`, val);
  const items = r.rows.slice(0, limite).map((x) => reelFront(x, x.aime));
  return { actif: true, items, suivant: r.rows.length > limite ? page + 1 : null };
});

get("/reels/:id", async (c) => {
  const r = await reelPublie(c.params.id);
  const u = await utilisateurCourant(c);
  const aime = !!u && !!(await un(db, "SELECT 1 FROM reel_likes WHERE reel_id = $1 AND utilisateur_id = $2", [r.id, u.id]));
  return reelFront(r, aime);
});

// ---------------------------------------------------------------------------- Fichiers
type Corps = ConstructorParameters<typeof Response>[0];

// Lecture partielle (Range) : indispensable à Safari/iOS pour lire une vidéo et pour se déplacer dedans.
async function servirFichier(c: Ctx, cle: string, cache: string): Promise<Response> {
  const f = await lire(cle);
  if (!f) throw erreur(404, "Fichier introuvable.");
  const base: Record<string, string> = { "content-type": f.typeMime, "accept-ranges": "bytes", "x-content-type-options": "nosniff", "cache-control": cache };
  const total = f.octets;
  const plage = /^bytes=(\d*)-(\d*)$/.exec(c.req.headers.get("range") ?? "");
  if (!plage || (!plage[1] && !plage[2])) {
    return new Response((f.corps instanceof Buffer ? new Uint8Array(f.corps) : f.corps) as Corps, { headers: { ...base, "content-length": String(total) } });
  }
  const debut = plage[1] ? Number(plage[1]) : Math.max(0, total - Number(plage[2]));
  let fin = plage[1] && plage[2] ? Number(plage[2]) : total - 1;
  fin = Math.min(fin, total - 1);
  if (debut > fin || debut >= total) {
    if (!(f.corps instanceof Buffer)) await (f.corps as ReadableStream).cancel().catch(() => {});
    return new Response(null, { status: 416, headers: { ...base, "content-range": `bytes */${total}` } });
  }
  const entetes = { ...base, "content-range": `bytes ${debut}-${fin}/${total}`, "content-length": String(fin - debut + 1) };
  if (f.corps instanceof Buffer) return new Response(new Uint8Array(f.corps.subarray(debut, fin + 1)), { status: 206, headers: entetes });

  // Flux distant : on saute les octets avant `debut` et on s'arrête à `fin`.
  const lecteur = (f.corps as ReadableStream<Uint8Array>).getReader();
  let position = 0;
  const flux = new ReadableStream<Uint8Array>({
    async pull(ctrl) {
      while (true) {
        const { done, value } = await lecteur.read();
        if (done) return ctrl.close();
        const suivant = position + value.length;
        if (suivant <= debut) { position = suivant; continue; }
        const a = Math.max(0, debut - position);
        const b = Math.min(value.length, fin + 1 - position);
        position = suivant;
        if (b > a) ctrl.enqueue(value.subarray(a, b));
        if (position > fin) { await lecteur.cancel().catch(() => {}); return ctrl.close(); }
        return;
      }
    },
    cancel: () => lecteur.cancel().catch(() => {}),
  });
  return new Response(flux, { status: 206, headers: entetes });
}

async function cleFichier(c: Ctx, colonne: "video_cle" | "affiche_cle") {
  if (!estUuid(c.params.id)) throw erreur(404, "Ce reel n'existe plus.");
  const r = await un<{ cle: string | null; statut: string }>(db, `SELECT ${colonne} AS cle, statut FROM reels WHERE id = $1`, [c.params.id]);
  if (!r?.cle) throw erreur(404, "Ce reel n'existe plus.");
  // Un reel masqué ou retiré n'est plus servi qu'à l'agence (aperçu depuis le back-office).
  if (r.statut !== "publie" && !(await membreCourant(c))) throw erreur(404, "Ce reel n'existe plus.");
  return { cle: r.cle, publique: r.statut === "publie" };
}
get("/reels/:id/video", async (c) => {
  const { cle, publique } = await cleFichier(c, "video_cle");
  return servirFichier(c, cle, publique ? "public, max-age=86400" : "private, no-store");
});
get("/reels/:id/affiche", async (c) => {
  const { cle, publique } = await cleFichier(c, "affiche_cle");
  return servirFichier(c, cle, publique ? "public, max-age=86400" : "private, no-store");
});

// ---------------------------------------------------------------------------- Interactions
post("/reels/:id/vue", async (c) => {
  const r = await reelPublie(c.params.id);
  const { cle } = await visiteur(c);
  const n = await db.query("INSERT INTO reel_vues (reel_id, visiteur) VALUES ($1,$2) ON CONFLICT DO NOTHING", [r.id, cle]);
  if (n.rowCount) await db.query("UPDATE reels SET vues = vues + 1 WHERE id = $1", [r.id]);
  return { ok: true };
});

post("/reels/:id/partage", async (c) => {
  const r = await reelPublie(c.params.id);
  await db.query("UPDATE reels SET nb_partages = nb_partages + 1 WHERE id = $1", [r.id]);
  return { ok: true };
});

// « J'aime » : on envoie l'état voulu, pas une bascule, pour que deux appuis rapides ne se contredisent pas.
post("/reels/:id/aimer", async (c) => {
  const u = await exigerUtilisateur(c);
  const { aime } = await c.body(z.object({ aime: z.boolean() }));
  const r = await reelPublie(c.params.id);
  if (aime) await db.query("INSERT INTO reel_likes (reel_id, utilisateur_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [r.id, u.id]);
  else await db.query("DELETE FROM reel_likes WHERE reel_id = $1 AND utilisateur_id = $2", [r.id, u.id]);
  const n = await un<{ nb_likes: number }>(db, "SELECT nb_likes FROM reels WHERE id = $1", [r.id]);
  return { aime, likes: n?.nb_likes ?? 0 };
});

get("/reels/:id/commentaires", async (c) => {
  const r = await reelPublie(c.params.id);
  const u = await utilisateurCourant(c);
  const page = Math.max(0, Number(c.url.searchParams.get("page") ?? 0));
  const rows = await db.query<any>(
    `SELECT k.id, k.texte, k.cree_le, k.utilisateur_id, u.nom
       FROM reel_commentaires k JOIN utilisateurs u ON u.id = k.utilisateur_id
      WHERE k.reel_id = $1 AND k.statut = 'visible' ORDER BY k.cree_le DESC LIMIT 31 OFFSET $2`, [r.id, page * 30]);
  return {
    items: rows.rows.slice(0, 30).map((x) => ({
      id: x.id, texte: x.texte, date: new Date(x.cree_le).toISOString(), auteur: prenomInitiale(x.nom), moi: u?.id === x.utilisateur_id,
    })),
    suivant: rows.rows.length > 30 ? page + 1 : null,
  };
});

post("/reels/:id/commentaires", async (c) => {
  const u = await exigerUtilisateur(c);
  const { texte } = await c.body(z.object({ texte: z.string().trim().min(1, "Écrivez votre commentaire.").max(300, "300 caractères maximum.") }));
  const r = await reelPublie(c.params.id);
  const recents = await un<{ n: number }>(db, "SELECT count(*)::int AS n FROM reel_commentaires WHERE utilisateur_id = $1 AND cree_le > now() - interval '1 minute'", [u.id]);
  if ((recents?.n ?? 0) >= 6) throw erreur(429, "Doucement : attendez un instant avant de commenter à nouveau.");
  const k = await un<{ id: string; cree_le: Date }>(db, "INSERT INTO reel_commentaires (reel_id, utilisateur_id, texte) VALUES ($1,$2,$3) RETURNING id, cree_le", [r.id, u.id, texte]);
  return { id: k!.id, texte, date: new Date(k!.cree_le).toISOString(), auteur: prenomInitiale(u.nom), moi: true };
});

del("/commentaires-reels/:id", async (c) => {
  const u = await exigerUtilisateur(c);
  if (!estUuid(c.params.id)) throw erreur(404, "Commentaire introuvable.");
  const n = await db.query("DELETE FROM reel_commentaires WHERE id = $1 AND utilisateur_id = $2", [c.params.id, u.id]);
  if (!n.rowCount) throw erreur(404, "Commentaire introuvable.");
  return { ok: true };
});

// Signalement d'un reel : même circuit que les annonces (le back-office le traite dans « Signalements »).
post("/reels/:id/signaler", async (c) => {
  const b = await c.body(z.object({ tel: z.string().max(20).optional(), motif: z.string().min(2).max(200), detail: z.string().max(2000).default("") }));
  const r = await reelPublie(c.params.id);
  const u = await utilisateurCourant(c);
  const tel = (b.tel ?? u?.tel ?? "").replace(/\D/g, "") || null;
  if (!u && !tel) throw erreur(422, "Indiquez un numéro de téléphone pour que nous puissions vous recontacter.");
  const recent = await un<{ n: number }>(db, "SELECT count(*)::int AS n FROM signalements WHERE (auteur_id = $1 OR tel = $2) AND cree_le > now() - interval '1 hour'", [u?.id ?? null, tel]);
  if ((recent?.n ?? 0) >= 5) throw erreur(429, "Vous avez déjà envoyé plusieurs signalements. Nous les traitons au plus vite.");
  const s = await un<{ numero: string }>(db, "INSERT INTO signalements (reel_id, auteur_id, tel, motif, detail) VALUES ($1,$2,$3,$4,$5) RETURNING numero", [r.id, u?.id ?? null, tel, b.motif, b.detail]);
  return { numero: s!.numero };
});
