import { useEffect, useState } from "react";

// Animation d'entrée de la marque : l'arche se dessine, la porte s'ouvre, le soleil se lève.
// Affichée une fois par session, sur les pages publiques ; un clic (ou Échap) la passe.
const CLE = "xt-intro";
const SANS_INTRO = ["/agence", "/bail", "/recu", "/connexion", "/mon-espace", "/proprietaires/deposer"];

function doitSAfficher() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  if (SANS_INTRO.some((p) => window.location.pathname.startsWith(p))) return false;
  try {
    return sessionStorage.getItem(CLE) !== "1";
  } catch {
    return true;
  }
}

const RAYONS = [...Array(8)].map((_, i) => {
  const a = (i * Math.PI) / 4;
  return { x1: 114 + 17 * Math.cos(a), y1: 24 + 17 * Math.sin(a), x2: 114 + 25 * Math.cos(a), y2: 24 + 25 * Math.sin(a) };
});

export function Intro() {
  const [visible, setVisible] = useState(doitSAfficher);

  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(CLE, "1");
    } catch {
      /* stockage indisponible : l'intro pourra se rejouer, sans conséquence */
    }
    const touche = (e: KeyboardEvent) => e.key === "Escape" && setVisible(false);
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [visible]);

  if (!visible) return null;
  const nom = "xwé tché";
  return (
    <div
      className="intro"
      role="presentation"
      aria-hidden="true"
      onClick={() => setVisible(false)}
      onAnimationEnd={(e) => e.animationName === "intro-sortie" && setVisible(false)}
    >
      <div className="intro__ba" style={{ left: "6%" }} />
      <div className="intro__ba" style={{ left: "70%", animationDelay: ".25s", height: 180 }} />
      <div className="intro__ba" style={{ left: "40%", animationDelay: ".5s", height: 110 }} />
      <svg className="intro__logo" viewBox="-10 -10 150 160">
        <path className="intro__trait" pathLength={1} d="M0 140V60a50 50 0 0 1 100 0v80" />
        <path className="intro__plein" fillRule="evenodd" d="M0 140V60a50 50 0 0 1 100 0v80Zm28 0V66a22 22 0 0 1 44 0v74Z" />
        <g className="intro__battant">
          <path d="M28 140V66a22 22 0 0 1 44 0v74Z" fill="#fff" opacity=".95" />
          <circle cx="62" cy="102" r="5" fill="#E11D48" />
        </g>
        <g className="intro__soleil">
          <circle cx="114" cy="24" r="12" fill="#FDE68A" />
          {RAYONS.map((r, i) => (
            <line key={i} {...r} />
          ))}
        </g>
      </svg>
      <div className="intro__mot">
        {[...nom].map((c, i) => (
          <span key={i} style={{ animationDelay: `${2.6 + i * 0.07}s` }}>
            {c === " " ? " " : c}
          </span>
        ))}
      </div>
      <div className="intro__slogan">Ouvrez la porte à votre prochain chez-vous</div>
    </div>
  );
}
