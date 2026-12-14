import { useEffect, useState } from "react";
import { battant, CADRE, RAYONS, SEUIL } from "../lib/porte";

// Animation d'entrée de la marque : le cadre se dessine, la porte s'ouvre sur la lumière, le nom apparaît.
// Affichée une fois par session, sur les pages publiques ; un clic (ou Échap) la passe.
const CLE = "xt-intro";
const SANS_INTRO = ["/agence", "/bail", "/recu", "/connexion", "/mon-espace", "/proprietaires/deposer", "/reels"];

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

const F = battant(0);
const O = battant(1);
const SPLINE = { calcMode: "spline" as const, keyTimes: "0;1", keySplines: "0.4 0.1 0.2 1", fill: "freeze" as const };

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
      <div className="intro__lueur" />
      <div className="intro__ba" style={{ left: "6%" }} />
      <div className="intro__ba" style={{ left: "70%", animationDelay: ".25s", height: 180 }} />
      <div className="intro__ba" style={{ left: "40%", animationDelay: ".5s", height: 110 }} />
      <svg className="intro__logo" viewBox="-10 -4 150 150">
        <defs>
          <linearGradient id="intro-ouv" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF3C4" />
            <stop offset="1" stopColor="#FFB21E" />
          </linearGradient>
        </defs>
        {/* l'intérieur éclairé, caché tant que la porte est fermée */}
        <rect className="intro__interieur" x="26" y="16" width="60" height="118" fill="url(#intro-ouv)" />
        {/* le battant : fermé, puis il pivote sur ses gentilles */}
        <g className="intro__battant">
          <polygon points={F.cuir} fill="#fff" opacity=".96">
            <animate attributeName="points" from={F.cuir} to={O.cuir} dur="1s" begin="2s" {...SPLINE} />
          </polygon>
          <polygon points={F.haut} fill="#0B6B73" opacity=".2">
            <animate attributeName="points" from={F.haut} to={O.haut} dur="1s" begin="2s" {...SPLINE} />
          </polygon>
          <polygon points={F.bas} fill="#0B6B73" opacity=".2">
            <animate attributeName="points" from={F.bas} to={O.bas} dur="1s" begin="2s" {...SPLINE} />
          </polygon>
          <circle cx={F.poignee[0]} cy={F.poignee[1]} r="4.5" fill="#0B6B73">
            <animate attributeName="cx" from={F.poignee[0]} to={O.poignee[0]} dur="1s" begin="2s" {...SPLINE} />
            <animate attributeName="cy" from={F.poignee[1]} to={O.poignee[1]} dur="1s" begin="2s" {...SPLINE} />
          </circle>
        </g>
        {/* cadre et seuil : ils se tracent */}
        <path className="intro__trait" pathLength={1} d={CADRE} />
        <path className="intro__plein" fillRule="evenodd" d={CADRE} />
        <rect className="intro__seuil" x={SEUIL.x} y={SEUIL.y} width={SEUIL.l} height={SEUIL.h} rx={SEUIL.r} />
        <g className="intro__rayons">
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
