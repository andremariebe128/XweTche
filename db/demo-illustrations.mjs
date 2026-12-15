// Illustrations de logements pour les données de test (aucune photo réelle n'est utilisée ni nécessaire).
// scene(sorte, type, largeur, hauteur, graine) renvoie un SVG ; sharp le convertit en WebP / PNG.
export function alea(graine) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const MURS = ["#F2E4C9", "#EBCFAE", "#E9C3A4", "#D8E9DC", "#D3E2F0", "#F5E7A9", "#F1D5D0", "#E6E1D3"];
const TOITS = ["#9A3B2E", "#7B4B34", "#4C5B63", "#0B6B73", "#6B3F2A"];
const PORTES = ["#0B6B73", "#8A5A36", "#B4432F", "#3C5A7D", "#2F7A4F"];
const pick = (r, l) => l[Math.floor(r() * l.length)];

const fenetre = (x, y, w, h, grille = true) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#BFE0EC"/><rect x="${x}" y="${y}" width="${w}" height="${h * 0.45}" rx="4" fill="#fff" opacity=".35"/>` +
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="none" stroke="#fff" stroke-width="6"/>` +
  (grille ? `<path d="M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}" stroke="#fff" stroke-width="4"/>` : "");

function facade(type, W, H, r) {
  const mur = pick(r, MURS), toit = pick(r, TOITS), porte = pick(r, PORTES);
  const sol = H * 0.78;
  let corps = "";
  const niveaux = type === "appartement" ? 3 : type === "maison" ? 2 : 1;
  const bx = W * 0.14, bw = W * 0.72, bh = (type === "appartement" ? H * 0.52 : type === "maison" ? H * 0.38 : H * 0.3);
  const by = sol - bh;
  corps += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${mur}"/>`;
  corps += `<rect x="${bx}" y="${sol - 14}" width="${bw}" height="14" fill="#000" opacity=".08"/>`;
  if (type === "maison") corps += `<path d="M${bx - 22} ${by}L${W / 2} ${by - H * 0.17}L${bx + bw + 22} ${by}Z" fill="${toit}"/><path d="M${bx - 22} ${by}L${W / 2} ${by - H * 0.17}" stroke="#000" stroke-opacity=".15" stroke-width="6"/>`;
  else corps += `<rect x="${bx - 14}" y="${by - 22}" width="${bw + 28}" height="22" rx="4" fill="${toit}"/>` + Array.from({ length: 14 }, (_, i) => `<path d="M${bx - 14 + (i * (bw + 28)) / 14} ${by - 22}v22" stroke="#000" stroke-opacity=".12" stroke-width="3"/>`).join("");
  const hn = bh / niveaux;
  for (let n = 0; n < niveaux; n++) {
    const yn = by + n * hn;
    if (n > 0) corps += `<rect x="${bx}" y="${yn - 4}" width="${bw}" height="8" fill="#000" opacity=".1"/>`;
    const fenetres = type === "appartement" ? 3 : 2;
    for (let i = 0; i < fenetres; i++) {
      const fx = bx + bw * (0.12 + (i * 0.76) / fenetres) + (type === "appartement" ? 6 : 0);
      if (n === niveaux - 1 && i === Math.floor(fenetres / 2) && type !== "appartement") continue;
      corps += fenetre(fx, yn + hn * 0.2, bw * (type === "appartement" ? 0.17 : 0.2), hn * 0.42);
    }
    if (type === "appartement" && n > 0) corps += `<rect x="${bx + bw * 0.1}" y="${yn + hn * 0.68}" width="${bw * 0.8}" height="10" fill="#444" opacity=".55"/>`;
  }
  // porte d'entrée, au rez-de-chaussée
  if (type === "boutique") {
    corps += `<rect x="${bx + bw * 0.12}" y="${sol - hn * 0.78}" width="${bw * 0.76}" height="${hn * 0.78}" fill="#fff" opacity=".6"/>` +
      `<rect x="${bx + bw * 0.12}" y="${sol - hn * 0.78}" width="${bw * 0.76}" height="${hn * 0.78}" fill="${porte}" opacity=".85"/>` +
      Array.from({ length: 9 }, (_, i) => `<path d="M${bx + bw * 0.12} ${sol - hn * 0.78 + (i * hn * 0.78) / 9}h${bw * 0.76}" stroke="#000" stroke-opacity=".15" stroke-width="3"/>`).join("") +
      Array.from({ length: 8 }, (_, i) => `<path d="M${bx + bw * 0.1 + i * (bw * 0.1)} ${by + 4}l${bw * 0.05} 32l${bw * 0.05} -32z" fill="${i % 2 ? "#fff" : "#E11D48"}" opacity=".9" transform="translate(0 ${hn * 0.02})"/>`).join("");
  } else {
    const px = bx + bw * (type === "appartement" ? 0.42 : 0.4), pw = bw * 0.18, ph = hn * 0.66;
    corps += `<rect x="${px}" y="${sol - ph}" width="${pw}" height="${ph}" rx="6" fill="${porte}"/><circle cx="${px + pw * 0.8}" cy="${sol - ph * 0.45}" r="5" fill="#FFE08A"/><rect x="${px + pw * 0.15}" y="${sol - ph * 0.9}" width="${pw * 0.7}" height="${ph * 0.3}" rx="3" fill="#fff" opacity=".18"/>`;
  }
  const arbres = [0.06, 0.93].map((x, i) => `<rect x="${W * x - 5}" y="${sol - H * 0.2}" width="10" height="${H * 0.2}" fill="#6B4A2B"/><g fill="#2F7A4F"><ellipse cx="${W * x}" cy="${sol - H * 0.22}" rx="${W * 0.07}" ry="${H * 0.05}" transform="rotate(${i ? 18 : -18} ${W * x} ${sol - H * 0.22})"/><ellipse cx="${W * x}" cy="${sol - H * 0.22}" rx="${W * 0.07}" ry="${H * 0.05}" transform="rotate(${i ? -28 : 28} ${W * x} ${sol - H * 0.22})"/></g>`).join("");
  return `<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FD1E6"/><stop offset="1" stop-color="#F6F1DC"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="url(#c)"/><circle cx="${W * 0.82}" cy="${H * 0.16}" r="${H * 0.07}" fill="#FFE08A"/>` +
    `<ellipse cx="${W * 0.25}" cy="${H * 0.14}" rx="${W * 0.1}" ry="${H * 0.03}" fill="#fff" opacity=".85"/>` +
    `<rect y="${sol}" width="${W}" height="${H - sol}" fill="#D9B98B"/><rect y="${sol + (H - sol) * 0.55}" width="${W}" height="${(H - sol) * 0.45}" fill="#C9A675"/>` + arbres + corps +
    `<rect x="${bx - 30}" y="${sol - 34}" width="${bw + 60}" height="34" fill="${mur}" opacity=".0"/>`;
}

function piece(sorte, W, H, r) {
  const mur = pick(r, MURS), sol = H * 0.7;
  let s = `<rect width="${W}" height="${H}" fill="${mur}"/><rect y="${sol}" width="${W}" height="${H - sol}" fill="#C9B79C"/>` +
    Array.from({ length: 7 }, (_, i) => `<path d="M${(i * W) / 6} ${sol}L${W / 2 + (i - 3) * W * 0.34} ${H}" stroke="#000" stroke-opacity=".07" stroke-width="3"/>`).join("") +
    `<rect y="${sol - 10}" width="${W}" height="10" fill="#000" opacity=".08"/>` + fenetre(W * 0.62, H * 0.12, W * 0.26, H * 0.34) +
    `<path d="M${W * 0.62} ${H * 0.46}l-${W * 0.22} ${H * 0.3}h${W * 0.5}z" fill="#FFF3C4" opacity=".22"/>`;
  if (sorte === "salon") {
    s += `<rect x="${W * 0.08}" y="${sol - H * 0.2}" width="${W * 0.46}" height="${H * 0.2}" rx="14" fill="${pick(r, PORTES)}"/><rect x="${W * 0.08}" y="${sol - H * 0.3}" width="${W * 0.46}" height="${H * 0.12}" rx="14" fill="#000" opacity=".12"/>` +
      `<rect x="${W * 0.62}" y="${sol - H * 0.07}" width="${W * 0.22}" height="${H * 0.07}" rx="6" fill="#7B4B34"/><rect x="${W * 0.1}" y="${H * 0.12}" width="${W * 0.2}" height="${H * 0.14}" rx="4" fill="#1B1F2A"/>`;
  } else if (sorte === "chambre") {
    s += `<rect x="${W * 0.1}" y="${sol - H * 0.2}" width="${W * 0.5}" height="${H * 0.22}" rx="10" fill="#fff"/><rect x="${W * 0.1}" y="${sol - H * 0.2}" width="${W * 0.5}" height="${H * 0.09}" rx="10" fill="${pick(r, PORTES)}"/>` +
      `<rect x="${W * 0.12}" y="${sol - H * 0.28}" width="${W * 0.16}" height="${H * 0.08}" rx="12" fill="#fff"/><rect x="${W * 0.72}" y="${H * 0.3}" width="${W * 0.2}" height="${H * 0.42}" rx="6" fill="#7B4B34"/><path d="M${W * 0.82} ${H * 0.3}v${H * 0.42}" stroke="#000" stroke-opacity=".25" stroke-width="3"/>`;
  } else if (sorte === "cuisine") {
    s += `<rect x="${W * 0.05}" y="${sol - H * 0.22}" width="${W * 0.9}" height="${H * 0.22}" fill="#fff"/><rect x="${W * 0.05}" y="${sol - H * 0.24}" width="${W * 0.9}" height="${H * 0.025}" fill="#555"/>` +
      Array.from({ length: 6 }, (_, i) => `<rect x="${W * 0.06 + i * W * 0.148}" y="${sol - H * 0.2}" width="${W * 0.135}" height="${H * 0.18}" rx="3" fill="${pick(r, PORTES)}" opacity=".85"/>`).join("") +
      `<rect x="${W * 0.3}" y="${sol - H * 0.3}" width="${W * 0.18}" height="${H * 0.06}" rx="4" fill="#222"/><rect x="${W * 0.05}" y="${H * 0.08}" width="${W * 0.5}" height="${H * 0.14}" rx="6" fill="#fff"/>`;
  } else {
    s += Array.from({ length: 9 }, (_, i) => Array.from({ length: 6 }, (_, j) => `<rect x="${(i * W) / 9}" y="${(j * sol) / 6}" width="${W / 9 - 2}" height="${sol / 6 - 2}" fill="#fff" opacity=".7"/>`).join("")).join("") +
      `<rect x="${W * 0.1}" y="${H * 0.08}" width="${W * 0.04}" height="${H * 0.3}" fill="#9AA5AB"/><ellipse cx="${W * 0.12}" cy="${H * 0.4}" rx="${W * 0.05}" ry="${H * 0.015}" fill="#9AA5AB"/>` +
      `<rect x="${W * 0.55}" y="${sol - H * 0.18}" width="${W * 0.2}" height="${H * 0.18}" rx="10" fill="#fff" stroke="#BFC7CB" stroke-width="3"/><rect x="${W * 0.57}" y="${sol - H * 0.3}" width="${W * 0.16}" height="${H * 0.12}" rx="6" fill="#fff" stroke="#BFC7CB" stroke-width="3"/>`;
  }
  return s;
}

export const SORTES = ["facade", "salon", "chambre", "cuisine", "douche"];
export function scene(sorte, type, W, H, graine) {
  const r = alea(graine * 31 + SORTES.indexOf(sorte) * 7 + 1);
  const corps = sorte === "facade" ? facade(type, W, H, alea(graine * 97)) : piece(sorte, W, H, alea(graine * 53 + SORTES.indexOf(sorte)));
  void r;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${corps}<rect width="${W}" height="${H}" fill="url(#v)" opacity="0"/></svg>`;
}
