// Données de démonstration pour les Reels (DÉVELOPPEMENT UNIQUEMENT) :
// fabrique 4 courtes vidéos verticales avec ffmpeg, les range dans .stockage/ et crée les reels correspondants.
//   npm run reels:demo
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import sharp from "sharp";

const url = process.env.DATABASE_URL;
if (!url || /neon\.(tech|build)/.test(url)) {
  console.error("Refus : ce script est réservé à une base locale (il ne doit jamais remplir la base Neon de production).");
  process.exit(1);
}
const police = ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"].find(existsSync);
const client = new pg.Client({ connectionString: url, ssl: false });
await client.connect();

const membre = (await client.query("SELECT id FROM membres_agence WHERE role IN ('etude','terrain','admin') AND statut = 'actif' ORDER BY cree_le LIMIT 1")).rows[0];
if (!membre) { console.error("Aucun membre d'agence : lancez d'abord npm run db:demo."); process.exit(1); }
const annonces = (await client.query("SELECT ref, titre, quartier FROM v_annonces_publiques ORDER BY publiee_le DESC LIMIT 4")).rows;

const scenes = [
  { titre: "Studio lumineux", legende: "Studio moderne, carrelé, cuisine équipée. Visite en 30 secondes !", mots: ["studio", "cotonou", "nouveaute"], couleurs: ["0b6b73", "ffb21e"] },
  { titre: "Appartement 2 chambres", legende: "Grand salon, deux chambres, parking sécurisé. Il part vite.", mots: ["appartement", "familial"], couleurs: ["f97316", "be185d"] },
  { titre: "Maison avec cour", legende: "Maison avec cour fermée, quartier calme. Parfait pour une famille.", mots: ["maison", "calme", "cour"], couleurs: ["0e7490", "166534"] },
  { titre: "Chambre-salon meublée", legende: "Chambre-salon propre, eau et électricité incluses.", mots: ["chambre-salon", "meuble"], couleurs: ["7c3aed", "f59e0b"] },
];
const dossier = join(process.cwd(), ".stockage", "reels", membre.id);
mkdirSync(join(dossier, "affiches"), { recursive: true });

let n = 0;
for (const [i, s] of scenes.entries()) {
  const cle = `reels/${membre.id}/demo-${i + 1}.webm`;
  const fichier = join(process.cwd(), ".stockage", cle);
  const texte = police ? `,drawtext=fontfile=${police}:text='${s.titre}':fontcolor=white:fontsize=64:x=(w-text_w)/2:y=h*0.42:box=1:boxcolor=black@0.35:boxborderw=24` : "";
  execFileSync("ffmpeg", ["-y", "-loglevel", "error",
    "-f", "lavfi", "-i", `gradients=s=720x1280:d=6:r=24:c0=0x${s.couleurs[0]}:c1=0x${s.couleurs[1]}:speed=0.04:seed=${i + 3}`,
    "-vf", `format=yuv420p${texte}`, "-c:v", "libvpx-vp9", "-b:v", "500k", "-deadline", "realtime", "-cpu-used", "8", "-an", fichier]);
  const afficheCle = `reels/${membre.id}/affiches/demo-${i + 1}.webp`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", fichier, "-frames:v", "1", join(dossier, "affiches", `demo-${i + 1}.png`)]);
  await sharp(join(dossier, "affiches", `demo-${i + 1}.png`)).webp({ quality: 74 }).toFile(join(process.cwd(), ".stockage", afficheCle));
  const dejaLa = await client.query("SELECT 1 FROM reels WHERE video_cle = $1", [cle]);
  if (dejaLa.rowCount) continue;
  await client.query(
    `INSERT INTO reels (auteur_id, annonce_id, legende, mots_cles, type_bien, video_cle, video_type, video_octets, affiche_cle, duree_s, largeur_px, hauteur_px, publie_le,
                        vues, nb_partages)
     SELECT $1, a.id, $3, $4, b.type, $5, 'video/webm', $6, $7, 6, 720, 1280, now() - ($8 || ' hours')::interval, $9, $10
       FROM annonces a JOIN biens b ON b.id = a.bien_id WHERE a.ref = $2`,
    [membre.id, annonces[i]?.ref, s.legende, s.mots, cle, statSync(fichier).size, afficheCle, String(i * 9 + 2), 40 - i * 7, i]);
  n++;
}
console.log(`${n} reel(s) de démonstration créé(s).`);
await client.end();
