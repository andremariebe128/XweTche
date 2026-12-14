import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import { amorcerAgence, useAgencePrete } from "../lib/agence";
import "../styles/agence.css";
import { Contenus, Equipe, Journal, Messages, ParametresPage, Signalements } from "./Administration";
import ConnexionAgence, { Invitation } from "./Connexion";
import { DossierEtude, FileEtude } from "./Etude";
import GabaritAgence from "./Gabarit";
import { Annonces, Baux, Terrain, Utilisateurs, Visites } from "./Operations";
import ReelsAgence from "./Reels";
import Tableau from "./Tableau";
import { Acces } from "./ui";

// Back-office de l'agence, chargé à part pour ne pas alourdir le site public.
export default function RoutesAgence() {
  const prete = useAgencePrete();
  useEffect(() => {
    void amorcerAgence();
  }, []);
  if (!prete) return <p className="gris" style={{ padding: "var(--s6)" }} role="status">Chargement…</p>;
  return (
    <Routes>
      <Route path="connexion" element={<ConnexionAgence />} />
      <Route path="invitation/:jeton" element={<Invitation />} />
      <Route element={<GabaritAgence />}>
        <Route index element={<Tableau />} />
        <Route path="etude" element={<Acces module="etude"><FileEtude /></Acces>} />
        <Route path="etude/:ref" element={<Acces module="annonces"><DossierEtude /></Acces>} />
        <Route path="annonces" element={<Acces module="annonces"><Annonces /></Acces>} />
        <Route path="reels" element={<Acces module="reels"><ReelsAgence /></Acces>} />
        <Route path="terrain" element={<Acces module="terrain"><Terrain /></Acces>} />
        <Route path="visites" element={<Acces module="visites"><Visites /></Acces>} />
        <Route path="baux" element={<Acces module="baux"><Baux /></Acces>} />
        <Route path="utilisateurs" element={<Acces module="utilisateurs"><Utilisateurs /></Acces>} />
        <Route path="signalements" element={<Acces module="signalements"><Signalements /></Acces>} />
        <Route path="messages" element={<Acces module="messages"><Messages /></Acces>} />
        <Route path="contenus" element={<Acces module="contenus"><Contenus /></Acces>} />
        <Route path="parametres" element={<Acces module="parametres"><ParametresPage /></Acces>} />
        <Route path="equipe" element={<Acces module="equipe"><Equipe /></Acces>} />
        <Route path="journal" element={<Acces module="journal"><Journal /></Acces>} />
        <Route path="*" element={<Acces module="tableau"><Tableau /></Acces>} />
      </Route>
    </Routes>
  );
}
