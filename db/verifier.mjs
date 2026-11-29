// Diagnostic : npm run db:verifier
// Dit sur QUELLE base l'application se connecte, si le schéma est complet, et teste une inscription + connexion
// réelles (annulées à la fin : rien n'est conservé). Utilise le même pilote que l'API.
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { hacherMotDePasse, verifierMotDePasse } from "../server/crypto.js";
import { db, tx, un } from "../server/db.js";

let ko = 0;
const ok = (m) => console.log(`  ✔ ${m}`);
const ech = (m, aide = "") => { ko++; console.log(`  ✘ ${m}${aide ? `\n      → ${aide}` : ""}`); };

console.log("1. Configuration (.env)");
const url = process.env.DATABASE_URL ?? "";
if (!url) { ech("DATABASE_URL manquant", "copiez .env.example en .env et collez la chaîne de connexion Neon (poolée)."); process.exit(1); }
const u = new URL(url);
ok(`base visée : ${u.hostname} / ${u.pathname.slice(1)}${/-pooler/.test(u.hostname) ? " (chaîne poolée)" : ""}`);
if (!/neon\.(tech|build)|localhost|127\.0\.0\.1/.test(u.hostname)) ech("L'hôte n'est ni Neon ni local", "vérifiez DATABASE_URL.");
(process.env.SESSION_SECRET ?? "").length >= 32 ? ok("SESSION_SECRET présent") : ech("SESSION_SECRET manquant ou trop court (32 caractères minimum)", "sans lui l'API répond « Le service n'est pas encore configuré » et personne ne peut s'inscrire ni se connecter.");
const major = Number(process.versions.node.split(".")[0]);
major >= 22 ? ok(`Node ${process.versions.node}`) : ok(`Node ${process.versions.node} (WebSocket fourni par le paquet ws)`);

console.log("2. Connexion et schéma");
try {
  const r = await un(db, "SELECT current_database() AS base, current_user AS role");
  ok(`connecté à « ${r.base} » en tant que ${r.role}`);
  const attendues = ["utilisateurs", "sessions", "tentatives_connexion", "membres_agence", "annonces", "biens", "baux", "paiements", "parametres", "villes", "quartiers", "schema_migrations"];
  const presentes = new Set((await db.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public'")).rows.map((x) => x.table_name));
  const manque = attendues.filter((t) => !presentes.has(t));
  manque.length ? ech(`tables absentes : ${manque.join(", ")}`, "lancez npm run db:seed sur CETTE base.") : ok("tables principales présentes");
  const dossier = join(dirname(fileURLToPath(import.meta.url)), "migrations");
  const fichiers = readdirSync(dossier).filter((n) => n.endsWith(".sql"));
  const faites = presentes.has("schema_migrations") ? (await db.query("SELECT nom FROM schema_migrations")).rows.length : 0;
  faites === fichiers.length ? ok(`${faites}/${fichiers.length} migrations appliquées`) : ech(`${faites}/${fichiers.length} migrations appliquées`, "lancez npm run db:migrate.");
  const n = await un(db, "SELECT (SELECT count(*) FROM utilisateurs)::int AS u, (SELECT count(*) FROM membres_agence)::int AS m, (SELECT count(*) FROM villes)::int AS v");
  ok(`${n.u} utilisateur(s), ${n.m} membre(s) agence, ${n.v} ville(s)`);
  if (n.v === 0) ech("données de référence absentes", "lancez npm run db:seed.");
} catch (e) {
  ech(`connexion impossible : ${e?.message || e?.error?.message || e?.code || e}`, "vérifiez DATABASE_URL (mot de passe, projet, branche) et que Neon n'est pas bloqué par votre réseau.");
  process.exit(1);
}

console.log("3. Inscription et connexion (annulées ensuite)");
class Annule extends Error {}
try {
  await tx(async (q) => {
    const tel = "0" + String(Math.floor(Math.random() * 9e9) + 1e9);
    const hash = await hacherMotDePasse("VerifTest123");
    const c = await un(q, `INSERT INTO utilisateurs (tel, nom, roles, role_actif, pin_hash) VALUES ($1,'Diagnostic',ARRAY['locataire']::role_utilisateur[],'locataire',$2) RETURNING id`, [tel, hash]);
    ok("inscription : compte créé");
    await q.query(`INSERT INTO sessions (jeton_hash, utilisateur_id, expire_le) VALUES ($1,$2, now() + interval '1 hour')`, ["diag-" + tel, c.id]);
    ok("session ouverte");
    const lu = await un(q, "SELECT pin_hash FROM utilisateurs WHERE id = $1", [c.id]);
    (await verifierMotDePasse("VerifTest123", lu.pin_hash)) ? ok("connexion : mot de passe vérifié") : ech("mot de passe non vérifié");
    throw new Annule();
  });
} catch (e) {
  if (!(e instanceof Annule)) ech(`échec : ${e?.message || e?.error?.message || e}`);
  else ok("test annulé : aucune donnée conservée");
}
console.log(ko ? `\n${ko} problème(s) à corriger.` : "\nTout est en ordre : l'API peut créer des comptes et connecter des utilisateurs sur cette base.");
process.exit(ko ? 1 : 0);
