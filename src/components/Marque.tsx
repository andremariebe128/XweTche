// Éléments de marque. Le logo est toujours le SVG du kit, jamais recomposé au clavier (6.1).
import { useId } from "react";
import { battant, CADRE, RAYONS, SEUIL } from "../lib/porte";

type VersionLogo = "couleur" | "negatif" | "sur-encre" | "noir" | "blanc" | "vertical";

// Rapports largeur / hauteur des fichiers du kit (public/brand).
const RAPPORT: Record<VersionLogo, number> = { couleur: 518 / 148, negatif: 518 / 148, "sur-encre": 518 / 148, noir: 518 / 148, blanc: 518 / 148, vertical: 1.48 };

export function Logo({ version = "couleur", largeur = 148 }: { version?: VersionLogo; largeur?: number }) {
  const l = Math.max(largeur, 120);
  return <img src={`/brand/xwe-tche-logo-${version}.svg`} alt="Xwé Tché" width={l} height={Math.round(l / RAPPORT[version])} />;
}

const reduit = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Le symbole : une porte entrouverte, sa poignée et la lumière qui s'en échappe.
 * `anime` : le battant pivote sur ses gentilles et la lumière jaillit (moments de marque : confirmations, états vides).
 * `battant` : couleur du cadre ; par défaut le dégradé de la marque. Passer var(--blanc) sur fond coloré.
 */
export function Porte({
  taille = 40,
  battant: couleurCadre,
  anime = false,
  className,
}: {
  taille?: number;
  battant?: string;
  anime?: boolean;
  className?: string;
}) {
  const id = useId();
  const clair = couleurCadre === "var(--blanc)" || couleurCadre === "#fff" || couleurCadre === "#ffffff";
  const ouvert = battant(1);
  const ferme = battant(0);
  const joue = anime && !reduit();
  const depart = joue ? ferme : ouvert;
  const cadre = couleurCadre ?? `url(#cd${id})`;
  const cuir = clair ? "#fff" : `url(#ba${id})`;
  const panneau = clair ? "#F97316" : "#fff";
  const op = clair ? 0.2 : 0.22;
  const anim = (from: string, to: string, attr = "points", delai = 0.25) =>
    joue ? <animate attributeName={attr} from={from} to={to} dur="0.9s" begin={`${delai}s`} fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.4 0.1 0.2 1" /> : null;
  return (
    <svg
      viewBox="0 0 130 140"
      width={taille}
      height={Math.round((taille * 140) / 130)}
      aria-hidden="true"
      className={`porte${joue ? " porte--anime" : ""}${className ? ` ${className}` : ""}`}
    >
      <defs>
        <linearGradient id={`cd${id}`} gradientUnits="userSpaceOnUse" x1="18" y1="6" x2="94" y2="140">
          <stop offset="0" stopColor="#F97316" />
          <stop offset="1" stopColor="#E11D48" />
        </linearGradient>
        <linearGradient id={`ou${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE9A8" />
          <stop offset="1" stopColor="#FFB21E" />
        </linearGradient>
        <linearGradient id={`ba${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E11D48" />
          <stop offset="1" stopColor="#9F1239" />
        </linearGradient>
      </defs>
      <rect x="26" y="16" width="60" height="118" fill={`url(#ou${id})`} />
      <polygon points={depart.cuir} fill={cuir} opacity={clair ? 0.95 : 1}>
        {anim(ferme.cuir, ouvert.cuir)}
      </polygon>
      <polygon points={depart.haut} fill={panneau} opacity={op}>
        {anim(ferme.haut, ouvert.haut)}
      </polygon>
      <polygon points={depart.bas} fill={panneau} opacity={op}>
        {anim(ferme.bas, ouvert.bas)}
      </polygon>
      <circle cx={depart.poignee[0]} cy={depart.poignee[1]} r="4.5" fill={clair ? "#E11D48" : "#FFE08A"}>
        {anim(String(ferme.poignee[0]), String(ouvert.poignee[0]), "cx")}
        {anim(String(ferme.poignee[1]), String(ouvert.poignee[1]), "cy")}
      </circle>
      <path fillRule="evenodd" fill={cadre} d={CADRE} />
      <rect x={SEUIL.x} y={SEUIL.y} width={SEUIL.l} height={SEUIL.h} rx={SEUIL.r} fill={cadre} />
      <g className="porte__rayons" stroke={clair ? "#FFD27A" : "#FBBF24"} strokeWidth="4" strokeLinecap="round">
        {RAYONS.map((r, i) => (
          <line key={i} {...r} />
        ))}
      </g>
    </svg>
  );
}
