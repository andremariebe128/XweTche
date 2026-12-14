import { useEffect, useState } from "react";
import { api } from "./api";

export interface Reel {
  id: string;
  ref: string;
  video: string;
  affiche?: string;
  legende: string;
  motsCles: string[];
  dureeS: number;
  largeur?: number;
  hauteur?: number;
  publieLe: string;
  vues: number;
  likes: number;
  commentaires: number;
  partages: number;
  aime: boolean;
  auteur: string;
  ville?: string;
  quartier?: string;
  typeBien?: string;
  annonce?: { ref: string; slug: string; type: string; quartier: string; ville: string; loyer: number; statut: string };
}

export interface ReponseFil {
  actif: boolean;
  items: Reel[];
  suivant: number | null;
}

export type Onglet = "pour-vous" | "tendances" | "recents";
export const ONGLETS: [Onglet, string][] = [
  ["pour-vous", "Pour vous"],
  ["tendances", "Tendances"],
  ["recents", "Récents"],
];

/** Petit nombre lisible : 1 250 → 1,3 k. */
export function compact(n: number) {
  if (n < 1000) return String(n);
  if (n < 10000) return (n / 1000).toFixed(1).replace(".", ",").replace(",0", "") + " k";
  if (n < 1_000_000) return Math.round(n / 1000) + " k";
  return (n / 1_000_000).toFixed(1).replace(".", ",").replace(",0", "") + " M";
}

/** « il y a 3 h » : repère de fraîcheur affiché sur chaque reel. */
export function ilYa(iso: string) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  if (min < 1440) return `il y a ${Math.round(min / 60)} h`;
  const j = Math.round(min / 1440);
  return j < 30 ? `il y a ${j} j` : new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

/** Quelques reels pour un bandeau (accueil, page d'annonce). */
export function useReelsBandeau(params: { annonce?: string; onglet?: Onglet; limite?: number }) {
  const [items, setItems] = useState<Reel[]>([]);
  const [pret, setPret] = useState(false);
  const { annonce, onglet = "tendances", limite = 8 } = params;
  useEffect(() => {
    let vivant = true;
    const q = new URLSearchParams({ onglet, limite: String(limite) });
    if (annonce) q.set("annonce", annonce);
    api.get<ReponseFil>(`/reels?${q}`).then((r) => vivant && setItems(r.actif ? r.items : [])).catch(() => {}).finally(() => vivant && setPret(true));
    return () => { vivant = false; };
  }, [annonce, onglet, limite]);
  return { items, pret };
}
