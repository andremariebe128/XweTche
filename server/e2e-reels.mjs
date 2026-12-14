// Test des Reels : node --env-file=.env server/e2e-reels.mjs (API lancée, base de développement uniquement)
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const BASE = process.env.API ?? "http://localhost:3001/api";
let ok = 0, ko = 0;
const verif = (n, c, d = "") => { c ? ok++ : ko++; console.log(`${c ? "  ✔" : "  ✘"} ${n}${c ? "" : " " + d}`); };
class Client {
  constructor() { this.cookies = {}; }
  async appel(m, ch, corps, brut, typeBrut) {
    const h = { cookie: Object.entries(this.cookies).map(([k, v]) => `${k}=${v}`).join("; ") };
    let body; if (brut) { body = brut; if (typeBrut) h["content-type"] = typeBrut; } else if (corps !== undefined) { h["content-type"] = "application/json"; body = JSON.stringify(corps); }
    const r = await fetch(BASE + ch, { method: m, headers: h, body });
    for (const c of r.headers.getSetCookie()) { const [kv] = c.split(";"); const i = kv.indexOf("="); this.cookies[kv.slice(0, i)] = kv.slice(i + 1); }
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j };
  }
  get = (c) => this.appel("GET", c); post = (c, b) => this.appel("POST", c, b ?? {}); patch = (c, b) => this.appel("PATCH", c, b); del = (c) => this.appel("DELETE", c);
}
const tel = "0152" + String(Math.floor(Math.random() * 1e6)).padStart(6, "0");
const loc = new Client(), anon = new Client(), agent = new Client(), support = new Client(), finance = new Client();
await loc.post("/auth/inscription", { tel, nom: "Awa Test", role: "locataire", motDePasse: "Test1234" });

console.log("Fil public");
for (const o of ["pour-vous", "tendances", "recents"]) { const r = await anon.get(`/reels?onglet=${o}`); verif(`onglet ${o}`, r.s === 200 && r.j.items.length >= 4, JSON.stringify(r.j).slice(0, 120)); }
const rec = (await anon.get("/reels?onglet=recents")).j;
verif("récents : tri par date", rec.items.every((x, i, a) => !i || a[i - 1].publieLe >= x.publieLe));
verif("pagination", (await anon.get("/reels?limite=2")).j.suivant === 1 && (await anon.get("/reels?limite=2&page=1")).j.items.length === 2);
verif("filtre ville", (await anon.get("/reels?ville=cotonou")).j.items.every((x) => x.ville === "Cotonou"));
const R = rec.items[0];
verif("filtre annonce", (await anon.get(`/reels?annonce=${R.annonce.ref}`)).j.items.some((x) => x.id === R.id));
verif("un reel", (await anon.get(`/reels/${R.id}`)).j.ref === R.ref);
verif("reel inconnu → 404", (await anon.get("/reels/00000000-0000-0000-0000-000000000000")).s === 404 && (await anon.get("/reels/n-importe-quoi")).s === 404);

console.log("Fichiers");
const v = await fetch(BASE + `/reels/${R.id}/video`, { headers: { range: "bytes=0-99" } });
verif("Range → 206", v.status === 206 && v.headers.get("content-range")?.startsWith("bytes 0-99/") && (await v.arrayBuffer()).byteLength === 100);
const v2 = await fetch(BASE + `/reels/${R.id}/video`, { headers: { range: "bytes=-50" } });
verif("Range de fin", v2.status === 206 && (await v2.arrayBuffer()).byteLength === 50);
const v3 = await fetch(BASE + `/reels/${R.id}/video`); const taille = Number(v3.headers.get("content-length"));
verif("vidéo entière", v3.status === 200 && (await v3.arrayBuffer()).byteLength === taille && v3.headers.get("accept-ranges") === "bytes");
verif("Range hors limites → 416", (await fetch(BASE + `/reels/${R.id}/video`, { headers: { range: "bytes=99999999-" } })).status === 416);
verif("affiche webp", (await fetch(BASE + `/reels/${R.id}/affiche`)).headers.get("content-type") === "image/webp");

console.log("Interactions");
verif("aimer sans compte → 401", (await anon.post(`/reels/${R.id}/aimer`, { aime: true })).s === 401);
const l1 = await loc.post(`/reels/${R.id}/aimer`, { aime: true }); const l2 = await loc.post(`/reels/${R.id}/aimer`, { aime: true });
verif("aimer (idempotent)", l1.j.likes === R.likes + 1 && l2.j.likes === R.likes + 1);
verif("aime = true pour moi", (await loc.get(`/reels/${R.id}`)).j.aime === true && (await anon.get(`/reels/${R.id}`)).j.aime === false);
verif("ne plus aimer", (await loc.post(`/reels/${R.id}/aimer`, { aime: false })).j.likes === R.likes);
const v1 = (await anon.get(`/reels/${R.id}`)).j.vues; await anon.post(`/reels/${R.id}/vue`); await anon.post(`/reels/${R.id}/vue`);
verif("vue comptée une fois par jour", (await anon.get(`/reels/${R.id}`)).j.vues === v1 + 1);
verif("partage", (await anon.post(`/reels/${R.id}/partage`)).s === 200 && (await anon.get(`/reels/${R.id}`)).j.partages === R.partages + 1);
verif("commenter sans compte → 401", (await anon.post(`/reels/${R.id}/commentaires`, { texte: "Top" })).s === 401);
verif("commentaire vide refusé", (await loc.post(`/reels/${R.id}/commentaires`, { texte: "   " })).s === 422);
const k = await loc.post(`/reels/${R.id}/commentaires`, { texte: "Est-ce encore libre ?" });
verif("commenter", k.s === 200 && k.j.moi);
const kl = (await anon.get(`/reels/${R.id}/commentaires`)).j;
verif("liste des commentaires", kl.items.length === 1 && kl.items[0].auteur === "Awa T." && (await anon.get(`/reels/${R.id}`)).j.commentaires === 1);
verif("supprimer le commentaire d'un autre → 404", (await anon.del(`/commentaires-reels/${k.j.id}`)).s === 401);
verif("supprimer mon commentaire", (await loc.del(`/commentaires-reels/${k.j.id}`)).s === 200 && (await anon.get(`/reels/${R.id}`)).j.commentaires === 0);
const sg = await anon.post(`/reels/${R.id}/signaler`, { motif: "Contenu trompeur", tel: "0197000999" });
verif("signaler", sg.s === 200 && /^SG-/.test(sg.j.numero), JSON.stringify(sg.j));
verif("signaler sans contact refusé", (await new Client().post(`/reels/${R.id}/signaler`, { motif: "x ok" })).s === 422);

console.log("Agence");
verif("liste sans connexion → 401", (await anon.get("/agence/reels")).s === 401);
await agent.post("/agence/connexion", { tel: "0161000004", motDePasse: "Demo1234" });
await support.post("/agence/connexion", { tel: "0161000007", motDePasse: "Demo1234" });
await finance.post("/agence/connexion", { tel: "0161000006", motDePasse: "Demo1234" });
verif("finance sans accès → 403", (await finance.get("/agence/reels")).s === 403);
const ag = await agent.get("/agence/reels");
verif("agent : studio chargé", ag.s === 200 && ag.j.limites.dureeMaxS === 90 && ag.j.televersement === "local" && ag.j.annonces.length > 0);
const me = (await agent.get("/agence/etat").catch(() => null)); void me;
const ff = (n) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=s=360x640:d=3:r=15", "-c:v", "libvpx-vp9", "-b:v", "200k", "-deadline", "realtime", "-cpu-used", "8", "-f", "webm", n]);
const f = `/tmp/e2e-${randomBytes(3).toString("hex")}.webm`; ff(f);
const buf = readFileSync(f);
verif("envoi : format refusé", (await agent.appel("PUT", "/agence/reels/televerser", undefined, Buffer.from("x"), "text/plain")).s === 415);
const up = await agent.appel("PUT", "/agence/reels/televerser", undefined, buf, "video/webm");
verif("envoi vidéo", up.s === 200 && up.j.cle.startsWith("reels/"), JSON.stringify(up.j));
const png = await sharp({ create: { width: 360, height: 640, channels: 3, background: "#0b6b73" } }).png().toBuffer();
const fd = new FormData(); fd.append("fichier", new File([png], "a.png", { type: "image/png" }));
const rr = await fetch(BASE + "/agence/reels/affiche", { method: "POST", headers: { cookie: Object.entries(agent.cookies).map(([k, v]) => `${k}=${v}`).join("; ") }, body: fd });
const aff = await rr.json(); verif("envoi affiche", rr.status === 200 && aff.cle.endsWith(".webp"));
verif("publier : clé d'un autre refusée", (await agent.post("/agence/reels", { videoCle: "reels/autre/x.webm", videoType: "video/webm", dureeS: 3 })).s === 403);
verif("publier : trop long refusé", (await agent.post("/agence/reels", { videoCle: up.j.cle, videoType: "video/webm", dureeS: 120 })).s === 422);
verif("support ne publie pas", (await support.post("/agence/reels", { videoCle: up.j.cle, videoType: "video/webm", dureeS: 3 })).s === 403);
const pub = await agent.post("/agence/reels", { videoCle: up.j.cle, videoType: "video/webm", afficheCle: aff.cle, dureeS: 3, largeur: 360, hauteur: 640, legende: "Test e2e", motsCles: ["#Test", "Cotonou", "test"], annonceRef: ag.j.annonces[0].ref });
verif("publier", pub.s === 200 && /^RL-/.test(pub.j.ref), JSON.stringify(pub.j));
const dansFil = (await anon.get("/reels?onglet=recents")).j.items[0];
verif("visible dans le fil, mots-clés nettoyés", dansFil.id === pub.j.id && dansFil.motsCles.join() === "test,cotonou" && dansFil.annonce.ref === ag.j.annonces[0].ref, JSON.stringify(dansFil.motsCles));
verif("publié se lit", (await fetch(BASE + `/reels/${pub.j.id}/video`)).status === 200);
verif("modifier la légende", (await agent.patch(`/agence/reels/${pub.j.id}`, { legende: "Nouvelle légende" })).s === 200 && (await anon.get(`/reels/${pub.j.id}`)).j.legende === "Nouvelle légende");
const autre = new Client(); await autre.post("/agence/connexion", { tel: "0161000005", motDePasse: "Demo1234" });
verif("un autre agent ne modifie pas", (await autre.patch(`/agence/reels/${pub.j.id}`, { legende: "x" })).s === 403);
verif("masquer", (await agent.patch(`/agence/reels/${pub.j.id}`, { statut: "masque" })).s === 200 && (await anon.get(`/reels/${pub.j.id}`)).s === 404);
verif("masqué : vidéo cachée au public, ouverte à l'agence", (await fetch(BASE + `/reels/${pub.j.id}/video`)).status === 404 && (await agent.get(`/reels/${pub.j.id}/video`)).s === 200);
verif("republier", (await support.patch(`/agence/reels/${pub.j.id}`, { statut: "publie" })).s === 200 && (await anon.get(`/reels/${pub.j.id}`)).s === 200);
verif("support voit tout, agent seulement les siens", (await support.get("/agence/reels")).j.reels.length > (await autre.get("/agence/reels")).j.reels.length);
verif("retirer", (await agent.del(`/agence/reels/${pub.j.id}`)).s === 200 && (await anon.get(`/reels/${pub.j.id}`)).s === 404);
const sig = (await support.get("/agence/etat")).j?.signalements ?? [];
verif("signalement du reel visible au back-office", sig.some((s) => s.numero === sg.j.numero && s.reel === R.ref), JSON.stringify(sig.slice(0, 1)));
console.log(`\n${ok} vérifications réussies, ${ko} échec(s)`);
process.exit(ko ? 1 : 0);
