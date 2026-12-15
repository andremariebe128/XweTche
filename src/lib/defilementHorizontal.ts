// Sur ordinateur, une rangée qui défile à l'horizontale (pastilles de filtre, bandeaux) ne répond pas à la molette :
// il faudrait Maj + molette ou un pavé tactile. On convertit donc la molette verticale en défilement horizontal
// quand le curseur est au-dessus d'une telle rangée, et seulement tant qu'elle peut encore bouger dans ce sens
// (au bout, la molette reprend le défilement de la page).
const RANGEES = ".pastilles:not(.pastilles--multi), .bande-reels, .reels__villes";

export function demarrerDefilementHorizontal() {
  if (typeof window === "undefined") return;
  document.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const rangee = (e.target as Element | null)?.closest?.(RANGEES) as HTMLElement | null;
      if (!rangee || rangee.scrollWidth <= rangee.clientWidth + 1) return;
      const max = rangee.scrollWidth - rangee.clientWidth;
      const vers = rangee.scrollLeft + e.deltaY;
      if ((e.deltaY < 0 && rangee.scrollLeft <= 0) || (e.deltaY > 0 && rangee.scrollLeft >= max - 1)) return;
      e.preventDefault();
      rangee.scrollLeft = Math.max(0, Math.min(max, vers));
    },
    { passive: false },
  );
}
