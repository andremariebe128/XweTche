// Retire les données de test créées par demo-donnees.mjs (et seulement elles).
//   npm run demo:nettoyer            (base locale)
//   npm run demo:nettoyer -- --oui   (base Neon)
import pg from "pg";
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL absent."); process.exit(1); }
const hote = new URL(url).hostname;
const distante = /neon\.(tech|build)/.test(hote);
if (distante && !process.argv.includes("--oui")) {
  console.error(`Cela va supprimer les données de TEST de la base « ${hote} » (annonces XT-5xxx, reels de démonstration, comptes 01901/01902).\nPour confirmer : npm run demo:nettoyer -- --oui`);
  process.exit(1);
}
const db = new pg.Client({ connectionString: url, ssl: distante ? { rejectUnauthorized: true } : false });
await db.connect();
await db.query("BEGIN");
try {
  const reels = (await db.query("DELETE FROM reels WHERE video_cle LIKE 'reels/demo/%'")).rowCount;
  const ann = (await db.query("WITH a AS (DELETE FROM annonces WHERE ref ~ '^XT-5[0-9]{3}$' RETURNING bien_id) DELETE FROM biens WHERE id IN (SELECT bien_id FROM a)")).rowCount;
  const users = (await db.query("DELETE FROM utilisateurs WHERE tel ~ '^01901[0-9]{5}$' OR tel ~ '^01902[0-9]{5}$'")).rowCount;
  const agents = (await db.query("DELETE FROM membres_agence WHERE tel = '0190300001'")).rowCount;
  await db.query("COMMIT");
  console.log(`✔ Retiré : ${reels} reel(s), ${ann} annonce(s), ${users} compte(s) fictif(s), ${agents} agent(s) de démonstration.`);
} catch (e) {
  await db.query("ROLLBACK");
  console.error("Rien n'a été supprimé :", e.message);
  process.exit(1);
}
await db.end();
