// npm run dev : lance l'API (port 3001) ET le site (port 5173) d'un seul coup, dans le même terminal.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

if (!existsSync(".env")) {
  console.error("\n✘ Fichier .env introuvable à la racine du projet.\n  Copiez .env.example en .env et remplissez DATABASE_URL et SESSION_SECRET (voir GUIDE.md, partie 2).\n");
  process.exit(1);
}
const processus = [
  ["api ", process.execPath, ["--env-file=.env", "--import", "tsx", "server/dev.ts"]],
  ["site", process.execPath, ["node_modules/vite/bin/vite.js"]],
].map(([nom, cmd, args]) => {
  const p = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
  const prefixe = (flux, sortie) => flux.on("data", (d) => String(d).split(/\r?\n/).filter(Boolean).forEach((l) => sortie.write(`[${nom}] ${l}\n`)));
  prefixe(p.stdout, process.stdout);
  prefixe(p.stderr, process.stderr);
  p.on("exit", (code) => { console.error(`[${nom}] arrêté (code ${code}).`); arreter(); });
  return p;
});
function arreter() { for (const p of processus) p.kill(); setTimeout(() => process.exit(0), 200); }
process.on("SIGINT", arreter);
process.on("SIGTERM", arreter);
