import { ArrowRight, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { TYPES, type TypeBien } from "../data/annonces";
import { fcfa } from "../lib/format";
import { compact, useReelsBandeau, type Onglet } from "../lib/reels";
import "../styles/reels.css";

// Rangée de vignettes verticales : mène au fil plein écran, positionné sur le reel choisi.
export function ReelsBandeau({ titre, surtitre, annonce, onglet = "tendances", id }: { titre: string; surtitre?: string; annonce?: string; onglet?: Onglet; id: string }) {
  const { items } = useReelsBandeau({ annonce, onglet, limite: 8 });
  if (!items.length) return null;
  return (
    <section className="section" aria-labelledby={id}>
      <div className="wrap">
        <div className="tete-section">
          <div>
            {surtitre && <p className="eyebrow">{surtitre}</p>}
            <h2 id={id} className="h2">{titre}</h2>
          </div>
          <Link to="/reels" className="btn btn--texte">Tous les reels <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
        <ul className="bande-reels">
          {items.map((r) => (
            <li key={r.id}>
              <Link to={`/reels/${r.id}`} className="vignette-reel" aria-label={`Regarder le reel : ${r.annonce ? `${TYPES[r.annonce.type as TypeBien] ?? r.annonce.type} à ${r.annonce.quartier}` : r.legende}`}>
                {r.affiche && <img src={r.affiche} alt="" loading="lazy" />}
                <span className="vignette-reel__lecture"><Play size={12} fill="currentColor" aria-hidden="true" /> {compact(r.vues)}</span>
                <span className="vignette-reel__bas">
                  <strong>{r.annonce ? (TYPES[r.annonce.type as TypeBien] ?? r.annonce.type) : r.ville ?? "Visite"}</strong>
                  <span>{r.annonce ? `${r.annonce.quartier} · ${fcfa(r.annonce.loyer)}` : r.legende.slice(0, 40)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
