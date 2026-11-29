import { useEffect, useState } from 'react';
import Phone from '../../components/Phone';
import Splash from '../../components/Splash';
import BottomNav from '../../components/BottomNav';
import { useStore } from '../../store/StoreContext';
import { DEFAULT_FILTERS } from '../../lib/filters';
import HomePage from './pages/HomePage';
import FavoritesPage from './pages/FavoritesPage';
import MessagesPage from './pages/MessagesPage';
import ProfilePage from './pages/ProfilePage';
import PropertyDetail from './components/PropertyDetail';
import AddPropertyFlow from './components/AddPropertyFlow';
import FiltersSheet from './components/FiltersSheet';
import VisitSheet from './components/VisitSheet';
import RentSheet from './components/RentSheet';
import PaymentSheet from './components/PaymentSheet';

const NAV = [
  { key: 'home', icon: 'house', label: 'Accueil' },
  { key: 'fav', icon: 'heart', label: 'Favoris' },
  { key: 'add', icon: 'plus', label: 'Ajouter un bien', center: true },
  { key: 'msg', icon: 'message-circle', label: 'Messages' },
  { key: 'me', icon: 'user-round', label: 'Profil' },
];

// Application des locataires et propriétaires. Aucune fonction agence ici.
export default function TenantApp({ introKey }) {
  const { requests } = useStore();
  const [tab, setTab] = useState('home');
  const [openId, setOpenId] = useState(null);   // fiche ouverte
  const [sheet, setSheet] = useState(null);     // { kind: 'filters' | 'visit' | 'pay' | 'rent', id? }
  const [adding, setAdding] = useState(false);  // formulaire « Ajouter un bien »
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [intro, setIntro] = useState(true);
  useEffect(() => { setIntro(true); }, [introKey]);

  const select = (key) => {
    if (key === 'add') return setAdding(true);
    setTab(key); setOpenId(null); setSheet(null);
  };
  const badge = requests.filter((r) => r.s === 'planifiee' || r.s === 'faite').length;
  const nav = NAV.map((n) => (n.key === 'msg' ? { ...n, badge } : n));
  const closeSheet = () => setSheet(null);

  return (
    <Phone>
      <div className="v" key={tab}>
        {tab === 'home' && <HomePage filters={filters} setFilters={setFilters} onOpen={setOpenId} onFilters={() => setSheet({ kind: 'filters' })} />}
        {tab === 'fav' && <FavoritesPage onOpen={setOpenId} />}
        {tab === 'msg' && <MessagesPage onRent={(id) => setSheet({ kind: 'rent', id })} />}
        {tab === 'me' && <ProfilePage onPayment={() => setSheet({ kind: 'pay' })} />}
      </div>
      <BottomNav items={nav} active={tab} onSelect={select} />

      {adding && <AddPropertyFlow onClose={() => setAdding(false)} onTrack={() => { setAdding(false); setTab('me'); }} />}
      {openId && (
        <PropertyDetail id={openId} onBack={() => setOpenId(null)}
          onAsk={() => setSheet({ kind: 'visit' })}
          onRent={(id) => setSheet({ kind: 'rent', id })}
          onMessages={() => { setOpenId(null); setTab('msg'); }} />
      )}
      {sheet?.kind === 'filters' && <FiltersSheet filters={filters} setFilters={setFilters} onClose={closeSheet} />}
      {sheet?.kind === 'visit' && <VisitSheet propertyId={openId} onClose={closeSheet} onDone={() => { setSheet(null); setOpenId(null); setTab('msg'); }} />}
      {sheet?.kind === 'rent' && <RentSheet requestId={sheet.id} onClose={closeSheet} />}
      {sheet?.kind === 'pay' && <PaymentSheet onClose={closeSheet} />}
      {intro && <Splash key={introKey} onDone={() => setIntro(false)} />}
    </Phone>
  );
}
