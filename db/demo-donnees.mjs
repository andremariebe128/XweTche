// Données de TEST : ~50 logements avec photos, 12 reels vidéo, des j'aime et des commentaires.
//   npm run demo:donnees            (50 logements)
//   npm run demo:donnees -- --n=80  (autre quantité)
//   npm run demo:nettoyer           (retire tout ce que ce script a créé)
//
// Tout est repérable pour pouvoir être retiré : annonces XT-5001 et suivantes, reels dont la vidéo est dans reels/demo/,
// comptes fictifs 0190100xxx (propriétaires), 0190200xxx (locataires) et 0190300001 (agent) si aucun agent n'existe.
// Les photos sont des illustrations générées ici : aucune photo réelle, aucun droit à gérer.
// À lancer par : node --env-file=.env --import tsx db/demo-donnees.mjs   (le script npm le fait pour vous)
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import sharp from "sharp";
import { alea, scene, SORTES } from "./demo-illustrations.mjs";
import { ecrire, lire } from "../server/storage.ts";

const racine = join(dirname(fileURLToPath(import.meta.url)));
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL absent : copiez .env.example en .env (voir GUIDE.md)."); process.exit(1); }
const hote = new URL(url).hostname;
const distante = /neon\.(tech|build)/.test(hote);
if (distante && !process.argv.includes("--oui")) {
  console.error(`\nCe script va ajouter des données FICTIVES dans la base « ${hote} » (Neon).\nC'est pensé pour des tests : retirez-les ensuite avec « npm run demo:nettoyer ».\nPour confirmer : npm run demo:donnees -- --oui\n`);
  process.exit(1);
}
const N = Math.min(300, Math.max(1, Number((process.argv.find((a) => a.startsWith("--n=")) ?? "--n=50").slice(4))));
const db = new pg.Client({ connectionString: url, ssl: distante ? { rejectUnauthorized: true } : false });
await db.connect();

const r = alea(20261215);
const pick = (l) => l[Math.floor(r() * l.length)];
const entre = (a, b, pas = 1) => a + Math.floor((r() * (b - a)) / pas) * pas;

// ----------------------------------------------------------------------- référence
const quartiers = (await db.query("SELECT q.id, q.nom, q.slug, q.ville_id, v.nom AS ville FROM quartiers q JOIN villes v ON v.id = q.ville_id ORDER BY q.id")).rows;
if (!quartiers.length) { console.error("Aucun quartier en base : lancez d'abord les migrations (npm run db:migrate)."); process.exit(1); }
const equipements = (await db.query("SELECT code FROM equipements")).rows.map((x) => x.code);

const TYPES = {
  "entree-couchee": { poids: 2, loyer: [15000, 30000], ch: 0, surf: [10, 16], titres: ["Entrée-couchée propre", "Entrée-couchée carrelée", "Entrée-couchée avec douche interne"] },
  "chambre-salon": { poids: 5, loyer: [30000, 65000], ch: 1, surf: [24, 40], titres: ["Chambre-salon carrelée", "Chambre-salon, cour fermée", "Chambre-salon avec plafond"] },
  studio: { poids: 4, loyer: [50000, 120000], ch: 1, surf: [22, 38], titres: ["Studio moderne", "Studio meublé", "Studio climatisé"] },
  appartement: { poids: 5, loyer: [110000, 350000], ch: 2, surf: [55, 120], titres: ["Appartement 2 chambres", "Appartement 3 chambres climatisé", "Appartement avec balcon"] },
  maison: { poids: 4, loyer: [120000, 450000], ch: 3, surf: [80, 200], titres: ["Maison avec cour", "Villa 3 chambres", "Maison familiale clôturée"] },
  boutique: { poids: 2, loyer: [40000, 180000], ch: 0, surf: [14, 40], titres: ["Boutique sur rue passante", "Local commercial", "Boutique avec rideau métallique"] },
};
const POIDS = Object.entries(TYPES).flatMap(([t, d]) => Array(d.poids).fill(t));
const REPERES = ["Face à la pharmacie", "À 200 m du marché", "Derrière l'église", "Près de l'école primaire", "À côté du maquis", "Non loin du carrefour", "À 5 min de la route principale", "Proche du centre de santé"];
const REGLES = ["Pas de fêtes bruyantes", "Animaux non acceptés", "Visiteurs jusqu'à 22 h", "Un mois de loyer d'avance en plus", "Entretien de la cour partagé"];

// ----------------------------------------------------------------------- comptes fictifs
async function compte(tel, nom, roles) {
  const x = await db.query("INSERT INTO utilisateurs (tel, nom, roles, role_actif, identite) VALUES ($1,$2,$3,$4,'verifiee') ON CONFLICT (tel) DO UPDATE SET nom = utilisateurs.nom RETURNING id", [tel, nom, roles, roles[0]]);
  return x.rows[0].id;
}
const NOMS_P = ["Koffi Agbo", "Mariam Sossou", "Jean Adjovi", "Félicité Gbaguidi", "Roger Hounkpatin"];
const NOMS_L = ["Awa Dossou", "Moussa Tidjani", "Prisca Akplogan", "Ibrahim Soulé", "Estelle Houessou", "Ghislain Vodounou", "Nadia Alao", "Cyrille Zannou", "Rosine Ahouansou", "Fidèle Kiki", "Sandra Médégan", "Bertrand Loko"];
const proprios = [];
for (const [i, n] of NOMS_P.entries()) proprios.push(await compte(`019010000${i + 1}`, n, ["proprietaire"]));
const locataires = [];
for (const [i, n] of NOMS_L.entries()) locataires.push(await compte(`01902${String(i + 1).padStart(5, "0")}`, n, ["locataire"]));

let agent = (await db.query("SELECT id FROM membres_agence WHERE role IN ('terrain','etude','admin') AND statut = 'actif' ORDER BY cree_le LIMIT 1")).rows[0]?.id;
if (!agent) agent = (await db.query("INSERT INTO membres_agence (nom, tel, role, statut) VALUES ('Agent démo', '0190300001', 'terrain', 'actif') ON CONFLICT (tel) DO UPDATE SET nom = membres_agence.nom RETURNING id")).rows[0].id;

// ----------------------------------------------------------------------- annonces
const LEGENDES = { facade: "Façade et entrée", salon: "Salon", chambre: "Chambre", cuisine: "Cuisine", douche: "Douche et toilettes" };
const refs = [];
let creees = 0;
for (let i = 0; i < N; i++) {
  const num = 5001 + i, ref = `XT-${num}`;
  const type = pick(POIDS), d = TYPES[type], q = pick(quartiers);
  const loyer = entre(d.loyer[0], d.loyer[1], 5000);
  const titre = `${pick(d.titres)} à ${q.nom}`;
  const slug = `xt-${num}-${type}-${q.slug}`;
  const jours = Math.floor(r() * 30);
  const statut = i % 13 === 7 ? "reservee" : i % 17 === 9 ? "louee" : "en_ligne";
  const equip = [...new Set(Array.from({ length: entre(3, 8) }, () => pick(equipements)))];
  await db.query("BEGIN");
  try {
    const existe = (await db.query("SELECT id FROM annonces WHERE ref = $1", [ref])).rowCount;
    if (existe) { await db.query("ROLLBACK"); refs.push({ ref, type }); continue; }
    const bien = (await db.query(
      `INSERT INTO biens (proprietaire_id, type, quartier_id, adresse, reperes, surface_m2, chambres, description, regles)
       VALUES ($1,$2::type_bien,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [pick(proprios), type, q.id, `Adresse exacte (test) — ${q.nom}`, [pick(REPERES), pick(REPERES)], entre(d.surf[0], d.surf[1]), d.ch,
        `${titre}. Logement de test : ${d.ch} chambre${d.ch > 1 ? "s" : ""}, bien entretenu, quartier calme et facile d'accès. Visite possible toute la semaine après contrôle de l'agence.`,
        [pick(REGLES), pick(REGLES)]])).rows[0].id;
    const a = (await db.query(
      `INSERT INTO annonces (ref, slug, bien_id, titre, loyer, avance_mois, caution_mois, charges, statut, soumise_le, publiee_le, verifie_le, agent_terrain_id, mise_en_avant, vues)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::statut_annonce, now() - ($10 || ' days')::interval - interval '3 days', now() - ($10 || ' days')::interval,
               $11, $12, $13, $14) RETURNING id`,
      [ref, slug, bien, titre, loyer, entre(2, 4), entre(1, 3), type === "appartement" ? entre(0, 20000, 5000) : 0, statut, String(jours),
        r() < 0.75 ? new Date(Date.now() - (jours + 1) * 864e5).toISOString().slice(0, 10) : null, agent, i % 16 === 3, entre(5, 400)])).rows[0].id;
    for (const e of equip) await db.query("INSERT INTO annonce_equipements (annonce_id, equipement) VALUES ($1,$2) ON CONFLICT DO NOTHING", [a, e]);
    const sortes = type === "boutique" ? ["facade", "salon", "chambre"] : SORTES.slice(0, entre(4, 6));
    for (const [n, s] of sortes.entries())
      await db.query("INSERT INTO medias (annonce_id, cle_webp, ordre, legende, largeur_px, hauteur_px) VALUES ($1,$2,$3,$4,1280,960)", [a, `demo/${ref}/${n + 1}.webp`, n + 1, type === "boutique" && s !== "facade" ? "Intérieur" : LEGENDES[s]]);
    await db.query("COMMIT");
    creees++;
    refs.push({ ref, type, id: a });
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  }
}
console.log(`✔ ${creees} annonce(s) créée(s) (${refs.length - creees} déjà là).`);

// ----------------------------------------------------------------------- photos : toute ligne « demo/… » reçoit son image
const lignes = (await db.query(
  "SELECT m.cle_webp, m.legende, b.type FROM medias m JOIN annonces a ON a.id = m.annonce_id JOIN biens b ON b.id = a.bien_id WHERE m.cle_webp LIKE 'demo/%'")).rows;
let photos = 0;
for (const l of lignes) {
  if (await lire(l.cle_webp)) continue;
  const sorte = /fa[cç]ade/i.test(l.legende ?? "") ? "facade" : /chambre/i.test(l.legende ?? "") ? "chambre" : /cuisine/i.test(l.legende ?? "") ? "cuisine" : /douche|toilet/i.test(l.legende ?? "") ? "douche" : "salon";
  const graine = [...l.cle_webp].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const webp = await sharp(Buffer.from(scene(sorte, l.type, 1280, 960, graine))).webp({ quality: 72 }).toBuffer();
  await ecrire(l.cle_webp, webp, "image/webp");
  photos++;
}
console.log(`✔ ${photos} photo(s) générée(s).`);

// ----------------------------------------------------------------------- reels
const deja = (await db.query("SELECT count(*)::int AS n FROM reels WHERE video_cle LIKE 'reels/demo/%'")).rows[0].n;
if (deja >= 12) console.log(`• Reels : ${deja} déjà présents, rien à ajouter.`);
else {
  for (let c = 1; c <= 6; c++) {
    await ecrire(`reels/demo/clip-${c}.webm`, readFileSync(join(racine, "demo-assets", `clip-${c}.webm`)), "video/webm");
    await ecrire(`reels/demo/affiche-${c}.webp`, readFileSync(join(racine, "demo-assets", `affiche-${c}.webp`)), "image/webp");
  }
  const CLIPS = ["chambre-salon", "appartement", "maison", "studio", "boutique", "entree-couchee"];
  const LEG = ["Visite express : tout ce qu'il faut savoir en 10 secondes.", "Le coup de cœur de la semaine, il ne restera pas longtemps.", "Lumineux, propre, quartier calme. Venez voir !", "Nouveau sur Xwé Tché : visite filmée par notre agent.", "Eau et courant au compteur, cour sécurisée.", "Parfait pour un premier logement."];
  const TAGS = [["visite", "nouveaute"], ["cotonou", "coupdecoeur"], ["calme", "famille"], ["bonplan"], ["meuble", "pretalemploi"], ["etudiant"]];
  const COM = ["Est-ce encore disponible ?", "Quel est le loyer exact ?", "Magnifique, je veux visiter !", "Le quartier est calme ?", "Merci pour la vidéo, très clair.", "Accepte-t-on les animaux ?", "Je suis intéressé, comment réserver ?", "Les charges sont comprises ?"];
  const dispo = refs.filter((x) => x.id);
  let n = 0;
  for (let i = 0; i < 12; i++) {
    const c = (i % 6) + 1;
    const cible = dispo.find((x) => x.type === CLIPS[c - 1] && !dispo.usage?.has(x.ref)) ?? pick(dispo.length ? dispo : [{}]);
    const rl = (await db.query(
      `INSERT INTO reels (auteur_id, annonce_id, legende, mots_cles, video_cle, video_type, video_octets, affiche_cle, duree_s, largeur_px, hauteur_px, publie_le, vues, nb_partages)
       VALUES ($1,$2,$3,$4,$5,'video/webm',$6,$7,9,540,960, now() - ($8 || ' hours')::interval, $9, $10) RETURNING id`,
      [agent, cible.id ?? null, pick(LEG), TAGS[c - 1], `reels/demo/clip-${c}.webm`, readFileSync(join(racine, "demo-assets", `clip-${c}.webm`)).length,
        `reels/demo/affiche-${c}.webp`, String(i * 14 + entre(1, 10)), entre(20, 1200), entre(0, 40)])).rows[0].id;
    const aimeurs = [...locataires].sort(() => r() - 0.5).slice(0, entre(0, locataires.length + 1));
    for (const u of aimeurs) await db.query("INSERT INTO reel_likes (reel_id, utilisateur_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [rl, u]);
    for (let k = 0; k < entre(0, 4); k++) await db.query("INSERT INTO reel_commentaires (reel_id, utilisateur_id, texte, cree_le) VALUES ($1,$2,$3, now() - ($4 || ' minutes')::interval)", [rl, pick(locataires), pick(COM), String(entre(5, 3000))]);
    n++;
  }
  console.log(`✔ ${n} reel(s) créé(s) avec j'aime et commentaires.`);
}
await db.end();
console.log("\nTerminé. Rechargez le site : /louer, /reels et l'accueil sont garnis.\nPour tout retirer : npm run demo:nettoyer");
