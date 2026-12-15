import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { Intro } from "./components/Intro";
import "./index.css";
import "./styles/composants.css";
import "./styles/pages.css";
import "./styles/pages-info.css";
import "./styles/espaces.css";
import "./styles/intro.css";
import "./styles/animations.css";
import { amorcerSession } from "./lib/compte";
import { chargerContenus } from "./lib/contenus";
import { chargerParametres } from "./lib/parametres";
import { demarrerDefilementHorizontal } from "./lib/defilementHorizontal";
import { demarrerRevelation } from "./lib/revelation";

// Au démarrage : session, réglages et contenus viennent de l'API.
void amorcerSession();
void chargerParametres();
void chargerContenus();
demarrerRevelation();
demarrerDefilementHorizontal();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Intro />
    </BrowserRouter>
  </StrictMode>,
);
