// Apparition douce des blocs au défilement. Les éléments déjà visibles au chargement ne bougent pas
// (pas de clignotement) ; seuls ceux qui entrent ensuite dans l'écran se révèlent, avec un léger décalage
// pour que les listes se déroulent une carte après l'autre. Désactivé si la personne réduit les animations.
const CIBLES = [
  ".tete-section", ".carte-annonce", ".quartier", ".engagement", ".etape", ".carte", ".bande-reels", ".fiche__bloc",
  ".bo-page .kpi", ".bo-page .carte", ".recap", ".bandeau",
].join(",");

export function demarrerRevelation() {
  if (typeof window === "undefined" || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const vus = new WeakSet<Element>();
  const io = new IntersectionObserver((entrees) => {
    for (const e of entrees) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("rev--vu");
      io.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

  const traiter = (racine: ParentNode) => {
    const noeuds = racine.querySelectorAll?.(CIBLES) ?? [];
    let rang = 0;
    noeuds.forEach((n) => {
      if (vus.has(n) || n.closest(".reels, .voile, .intro")) return;
      vus.add(n);
      const r = n.getBoundingClientRect();
      if (r.height === 0 || r.width === 0) return; // masqué à cette taille d'écran : rien à révéler
      if (r.top < window.innerHeight * 0.95 && r.bottom > 0) return; // déjà à l'écran : on ne touche à rien
      (n as HTMLElement).style.setProperty("--rev-delai", `${Math.min(rang % 6, 5) * 70}ms`);
      n.classList.add("rev");
      io.observe(n);
      rang++;
    });
  };
  traiter(document);
  let plan = 0;
  new MutationObserver(() => {
    cancelAnimationFrame(plan);
    plan = requestAnimationFrame(() => traiter(document));
  }).observe(document.body, { childList: true, subtree: true });
}
