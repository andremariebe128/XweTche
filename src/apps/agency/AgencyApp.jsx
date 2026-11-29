import { useState } from 'react';
import Phone from '../../components/Phone';
import BottomNav from '../../components/BottomNav';
import { useStore } from '../../store/StoreContext';
import DashboardPage from './pages/DashboardPage';
import ExamsPage from './pages/ExamsPage';
import VisitsPage from './pages/VisitsPage';
import RentalsPage from './pages/RentalsPage';
import MorePage from './pages/MorePage';

// Application de l'agence. Séparée de l'application locataire : accès réservé aux agents.
// En production : connexion agent dédiée + droits par rôle appliqués côté serveur.
export default function AgencyApp() {
  const { properties, requests } = useStore();
  const [tab, setTab] = useState('dash');
  const toExam = properties.filter((p) => !p.ex && p.s !== 'publie').length;
  const toVisit = requests.filter((r) => r.s === 'demande' || r.s === 'planifiee').length;
  const toRent = requests.filter((r) => r.s === 'louer').length;
  const nav = [
    { key: 'dash', icon: 'layout-dashboard', label: 'Tableau' },
    { key: 'exam', icon: 'clipboard-check', label: 'Examens', badge: toExam },
    { key: 'vis', icon: 'calendar-check', label: 'Visites', badge: toVisit },
    { key: 'loc', icon: 'key-round', label: 'Locations', badge: toRent },
    { key: 'more', icon: 'menu', label: 'Plus' },
  ];
  return (
    <Phone className="ag">
      <div className="v" key={tab}>
        {tab === 'dash' && <DashboardPage />}
        {tab === 'exam' && <ExamsPage />}
        {tab === 'vis' && <VisitsPage />}
        {tab === 'loc' && <RentalsPage />}
        {tab === 'more' && <MorePage />}
      </div>
      <BottomNav items={nav} active={tab} onSelect={setTab} />
    </Phone>
  );
}
