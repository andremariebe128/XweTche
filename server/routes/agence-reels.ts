import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { exigerMembre, journaliser, type Membre } from "../auth.js";
import { config } from "../config.js";
import { db, un } from "../db.js";
import { erreur, get, patch, post, put, del, json, type Ctx } from "../http.js";
import { param } from "../referentiel.js";
import { ecrire, octets } from "../storage.js";

const TYPES_VIDEO = ["video/mp4", "video/webm", "video/quicktime"];
const EXT: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
const moderateur = (m: Membre) => m.role === "support" || m.role === "admin";
const estUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

async function limites() {
  return { dureeMaxS: await param("reel_duree_max_s", 90), tailleMaxMo: await param("reel_taille_max_mo", 80) };
}

// Les fichiers d'un agent vivent sous reels/<son id>/ : on refuse toute clé qui n'y est pas.
const prefixe = (m: Membre) => `reels/${m.id}/`;

// ---------------------------------------------------------------------------- Liste
get("/agence/reels", async (c) => {
  const m = await exigerMembre(c, "reels");
  const r = await db.query<any>(
    `SELECT r.id, r.ref, r.legende, r.mots_cles, r.statut, r.motif_retrait, r.duree_s, r.vues, r.nb_likes, r.nb_commentaires, r.nb_partages,
            r.publie_le, r.affiche_cle IS NOT NULL AS a_affiche, r.auteur_id, m.nom AS auteur, a.ref AS annonce_ref,
            (SELECT count(*)::int FROM signalements s WHERE s.reel_id = r.id AND s.statut IN ('nouveau','en_cours')) AS signalements
       FROM reels r JOIN membres_agence m ON m.id = r.auteur_id LEFT JOIN annonces a ON a.id = r.annonce_id
      WHERE r.statut <> 'retire' AND ($1::boolean OR r.auteur_id = $2) ORDER BY r.publie_le DESC LIMIT 300`, [moderateur(m), m.id]);
  const annonces = await db.query<any>(
    "SELECT ref, titre, quartier, ville, type FROM v_annonces_publiques ORDER BY publiee_le DESC LIMIT 200");
  return {
    limites: await limites(),
    televersement: config.blobConfigured ? "blob" : "local",
    peutModerer: moderateur(m),
    annonces: annonces.rows,
    reels: r.rows.map((x) => ({
      id: x.id, ref: x.ref, legende: x.legende, motsCles: x.mots_cles, statut: x.statut, dureeS: x.duree_s,
      vues: x.vues, likes: x.nb_likes, commentaires: x.nb_commentaires, partages: x.nb_partages,
      publieLe: new Date(x.publie_le).toISOString(), affiche: x.a_affiche ? `/api/reels/${x.id}/affiche` : undefined,
      video: `/api/reels/${x.id}/video`, auteur: x.auteur, annonce: x.annonce_ref ?? undefined, signalements: x.signalements,
      miens: x.auteur_id === m.id,
    })),
  };
});

// ---------------------------------------------------------------------------- Envoi des fichiers
// Production : la vidéo part directement du navigateur vers Vercel Blob (une fonction ne reçoit que 4,5 Mo).
// Ici on ne fait que délivrer le jeton, après avoir vérifié le rôle et fixé le dossier, les formats et le poids.
post("/agence/reels/jeton", async (c: Ctx) => {
  if (!config.blobConfigured) throw erreur(400, "Le stockage vidéo n'est pas configuré sur ce serveur.");
  const body = (await c.req.json().catch(() => null)) as HandleUploadBody | null;
  if (!body) throw erreur(400, "Requête invalide.");
  const reponse = await handleUpload({
    body,
    request: c.req,
    onBeforeGenerateToken: async (chemin) => {
      const m = await exigerMembre(c, "reels");
      if (!chemin.startsWith(prefixe(m)) || chemin.includes("..")) throw erreur(403, "Dossier d'envoi refusé.");
      const { tailleMaxMo } = await limites();
      return { allowedContentTypes: TYPES_VIDEO, maximumSizeInBytes: tailleMaxMo * 1024 * 1024, addRandomSuffix: false, allowOverwrite: false };
    },
  });
  return reponse;
});

// Développement sans Blob : la vidéo arrive en corps brut et va dans .stockage/ (refusé en production).
put("/agence/reels/televerser", async (c) => {
  const m = await exigerMembre(c, "reels");
  if (config.blobConfigured || config.production) throw erreur(400, "Utilisez l'envoi direct vers le stockage.");
  const type = (c.req.headers.get("content-type") ?? "").split(";")[0];
  if (!TYPES_VIDEO.includes(type)) throw erreur(415, "Format non accepté. Envoyez une vidéo MP4, WebM ou MOV.");
  const { tailleMaxMo } = await limites();
  const buf = Buffer.from(await c.req.arrayBuffer());
  if (!buf.length) throw erreur(422, "Aucune vidéo reçue.");
  if (buf.length > tailleMaxMo * 1024 * 1024) throw erreur(413, `Cette vidéo est trop lourde (${tailleMaxMo} Mo maximum).`);
  const cle = `${prefixe(m)}${randomUUID()}.${EXT[type]}`;
  await ecrire(cle, buf, type);
  return { cle };
});

// Image de couverture : capturée dans la vidéo par le navigateur, réduite ici (petite, donc envoyée à travers l'API).
post("/agence/reels/affiche", async (c) => {
  const m = await exigerMembre(c, "reels");
  let form: FormData;
  try { form = await c.req.formData(); } catch { throw erreur(400, "L'image n'a pas pu être lue."); }
  const f = form.get("fichier");
  if (!(f instanceof File) || f.size > 3 * 1024 * 1024) throw erreur(422, "Image absente ou trop lourde.");
  let webp: Buffer;
  try { webp = await sharp(Buffer.from(await f.arrayBuffer())).rotate().resize({ width: 720, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer(); }
  catch { throw erreur(422, "Cette image est illisible."); }
  const cle = `${prefixe(m)}affiches/${randomUUID()}.webp`;
  await ecrire(cle, webp, "image/webp");
  return { cle };
});

// ---------------------------------------------------------------------------- Publication
const mots = z.array(z.string().trim().min(1).max(30)).max(8).default([]);
const nettoyerMots = (l: string[]) => [...new Set(l.map((x) => x.replace(/^#+/, "").toLowerCase().replace(/[^\p{L}\p{N}_-]/gu, "")).filter(Boolean))].slice(0, 8);

post("/agence/reels", async (c) => {
  const m = await exigerMembre(c, "reels");
  if (m.role === "support") throw erreur(403, "Votre rôle ne permet pas de publier un reel.");
  const b = await c.body(z.object({
    videoCle: z.string().max(300), videoType: z.enum(["video/mp4", "video/webm", "video/quicktime"]),
    afficheCle: z.string().max(300).nullable().optional(),
    dureeS: z.number().int().min(1).max(180), largeur: z.number().int().min(1).max(10000).optional(), hauteur: z.number().int().min(1).max(10000).optional(),
    legende: z.string().trim().max(300).default(""), motsCles: mots, annonceRef: z.string().max(20).nullable().optional(), villeSlug: z.string().max(60).nullable().optional(),
  }));
  const lim = await limites();
  if (b.dureeS > lim.dureeMaxS) throw erreur(422, `Un reel dure ${lim.dureeMaxS} secondes au maximum.`);
  if (!b.videoCle.startsWith(prefixe(m)) || b.videoCle.includes("..")) throw erreur(403, "Cette vidéo n'a pas été envoyée par votre compte.");
  if (b.afficheCle && (!b.afficheCle.startsWith(prefixe(m)) || b.afficheCle.includes(".."))) throw erreur(403, "Cette image n'a pas été envoyée par votre compte.");
  const poids = await octets(b.videoCle);
  if (!poids) throw erreur(422, "La vidéo n'a pas été reçue. Relancez l'envoi.");
  if (poids > lim.tailleMaxMo * 1024 * 1024) throw erreur(413, `Cette vidéo est trop lourde (${lim.tailleMaxMo} Mo maximum).`);

  const a = b.annonceRef ? await un<{ id: string; type: string }>(db, "SELECT a.id, bi.type::text AS type FROM annonces a JOIN biens bi ON bi.id = a.bien_id WHERE a.ref = $1", [b.annonceRef]) : null;
  if (b.annonceRef && !a) throw erreur(422, "Cette annonce n'existe pas.");
  const ville = b.villeSlug ? await un<{ id: number }>(db, "SELECT id FROM villes WHERE slug = $1", [b.villeSlug]) : null;
  const r = await un<{ id: string; ref: string }>(db,
    `INSERT INTO reels (auteur_id, annonce_id, legende, mots_cles, ville_id, type_bien, video_cle, video_type, video_octets, affiche_cle, duree_s, largeur_px, hauteur_px)
     VALUES ($1,$2,$3,$4,$5,$6::type_bien,$7,$8,$9,$10,$11,$12,$13) RETURNING id, ref`,
    [m.id, a?.id ?? null, b.legende, nettoyerMots(b.motsCles), ville?.id ?? null, a?.type ?? null, b.videoCle, b.videoType, poids, b.afficheCle ?? null, b.dureeS, b.largeur ?? null, b.hauteur ?? null]);
  await journaliser(m, "Reel publié", r!.ref, { annonce: b.annonceRef ?? null });
  return { id: r!.id, ref: r!.ref };
});

async function reelModifiable(c: Ctx, m: Membre) {
  if (!estUuid(c.params.id)) throw erreur(404, "Ce reel n'existe pas.");
  const r = await un<{ id: string; ref: string; auteur_id: string; statut: string }>(db, "SELECT id, ref, auteur_id, statut FROM reels WHERE id = $1 AND statut <> 'retire'", [c.params.id]);
  if (!r) throw erreur(404, "Ce reel n'existe pas.");
  if (r.auteur_id !== m.id && !moderateur(m)) throw erreur(403, "Seul l'auteur du reel ou le support peut le modifier.");
  return r;
}

patch("/agence/reels/:id", async (c) => {
  const m = await exigerMembre(c, "reels");
  const r = await reelModifiable(c, m);
  const b = await c.body(z.object({ legende: z.string().trim().max(300).optional(), motsCles: mots.optional(), statut: z.enum(["publie", "masque"]).optional() }));
  await db.query(
    "UPDATE reels SET legende = COALESCE($2, legende), mots_cles = COALESCE($3, mots_cles), statut = COALESCE($4::statut_reel, statut) WHERE id = $1",
    [r.id, b.legende ?? null, b.motsCles ? nettoyerMots(b.motsCles) : null, b.statut ?? null]);
  await journaliser(m, b.statut === "masque" ? "Reel masqué" : b.statut === "publie" ? "Reel republié" : "Reel modifié", r.ref);
  return { ok: true };
});

// Retirer = le reel disparaît partout (on garde la ligne et les fichiers pour le journal et d'éventuels litiges).
del("/agence/reels/:id", async (c) => {
  const m = await exigerMembre(c, "reels");
  const r = await reelModifiable(c, m);
  await db.query("UPDATE reels SET statut = 'retire', motif_retrait = $2 WHERE id = $1", [r.id, `Retiré par ${m.nom}`]);
  await journaliser(m, "Reel retiré", r.ref);
  return json({ ok: true });
});

