// Éléments de marque. Le logo est toujours le SVG du kit, jamais recomposé au clavier (6.1).
import { useId } from "react";

type VersionLogo = "couleur" | "negatif" | "sur-encre" | "noir" | "blanc" | "vertical";

// Rapports largeur / hauteur des fichiers du kit (public/brand).
const RAPPORT: Record<VersionLogo, number> = { couleur: 518 / 148, negatif: 518 / 148, "sur-encre": 518 / 148, noir: 518 / 148, blanc: 518 / 148, vertical: 1.48 };

export function Logo({ version = "couleur", largeur = 148 }: { version?: VersionLogo; largeur?: number }) {
  const l = Math.max(largeur, 120);
  return <img src={`/brand/xwe-tche-logo-${version}.svg`} alt="Xwé Tché" width={l} height={Math.round(l / RAPPORT[version])} />;
}

const ARCHE = "M0 140V60a50 50 0 0 1 100 0v80Zm28 0V66a22 22 0 0 1 44 0v74Z";
const VANTAIL = "M28 140V66a22 22 0 0 1 44 0v74Z";

/**
 * Le symbole : l'arche de la porte, sa poignée et le soleil.
 * `anime` : le battant s'ouvre, le soleil se lève (moments de marque : chargement, confirmations, états vides).
 * `battant` : couleur de l'arche ; par défaut le dégradé de la marque. Passer var(--blanc) sur fond coloré.
 */
export function Porte({
  taille = 40,
  battant,
  anime = false,
  className,
}: {
  taille?: number;
  battant?: string;
  anime?: boolean;
  className?: string;
}) {
  const id = useId();
  const clair = battant === "var(--blanc)" || battant === "#fff" || battant === "#ffffff";
  const arche = battant ?? `url(#${id})`;
  return (
    <svg
      viewBox="0 0 130 140"
      width={taille}
      height={Math.round((taille * 140) / 130)}
      aria-hidden="true"
      className={`porte${anime ? " porte--anime" : ""}${className ? ` ${className}` : ""}`}
    >
      {!battant && (
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="95" y2="140">
            <stop offset="0" stopColor="#FBBF24" />
            <stop offset=".55" stopColor="#F97316" />
            <stop offset="1" stopColor="#E11D48" />
          </linearGradient>
        </defs>
      )}
      <path className="porte__arche" fillRule="evenodd" fill={arche} d={ARCHE} />
      {anime && (
        <g className="porte__vantail">
          <path d={VANTAIL} fill={clair ? "#fff" : arche} opacity={clair ? 0.95 : 0.3} />
          <circle cx="62" cy="102" r="5" fill={clair ? "#FBBF24" : "#E11D48"} />
        </g>
      )}
      <circle className="porte__poignee" cx="50" cy="102" r="8" fill={clair ? "#FBBF24" : "#E11D48"} />
      <circle className="porte__soleil" cx="114" cy="24" r="12" fill="#FBBF24" />
    </svg>
  );
}
