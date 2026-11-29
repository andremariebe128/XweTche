import { CATEGORIES, CITIES } from '../../../data/constants';
import { filterProperties } from '../../../lib/filters';
import { toggleTheme } from '../../../lib/theme';
import { useStore } from '../../../store/StoreContext';
import { useToast } from '../../../components/Phone';
import { LogoMark } from '../../../components/Logo';
import Icon from '../../../components/Icon';
import PropertyCard from '../../../components/PropertyCard';
import Empty from '../../../components/Empty';

export default function HomePage({ filters, setFilters, onOpen, onFilters }) {
  const { properties, alert, toggleAlert } = useStore();
  const toast = useToast();
  const results = filterProperties(properties, filters);
  const set = (patch) => setFilters((f) => ({ ...f, ...patch }));
  const onAlert = () => { toggleAlert(); toast(alert ? 'Alerte retirée' : 'Alerte créée : vous serez prévenu des nouveaux biens.'); };

  return (
    <>
      <div className="hd">
        <div className="row">
          <div>
            <small>Bienvenue sur</small>
            <div className="lg"><LogoMark /><h1>xwé tché</h1></div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="ib" aria-label="Changer de thème" onClick={toggleTheme}><Icon name="sun-moon" /></button>
            <button className="ib" aria-label="Alerte de recherche" style={{ opacity: alert ? 1 : 0.75 }} onClick={onAlert}><Icon name={alert ? 'bell-ring' : 'bell'} /></button>
          </div>
        </div>
        <p style={{ margin: '12px 0 0', maxWidth: '24ch', fontWeight: 500 }}>Ouvrez la porte à votre prochain chez-vous.</p>
      </div>

      <div className="sr">
        <Icon name="search" />
        <input placeholder="Quartier, ville, type de bien…" aria-label="Recherche" value={filters.q} onChange={(e) => set({ q: e.target.value })} />
      </div>

      <div className="ch">
        {CATEGORIES.map((c) => <button key={c} className={`chip ${filters.cat === c ? 'on' : ''}`} onClick={() => set({ cat: c })}>{c}</button>)}
      </div>

      <div className="fl">
        <span>{results.length} bien(s)</span>
        <button className="chip" onClick={onFilters}><Icon name="sliders-horizontal" />Filtres</button>
      </div>
      <div className="fl" style={{ paddingTop: 0 }}>
        <select aria-label="Ville" value={filters.city} onChange={(e) => set({ city: e.target.value })}>
          {['Toutes', ...CITIES].map((c) => <option key={c}>{c}</option>)}
        </select>
        <select aria-label="Tri" value={filters.sort} onChange={(e) => set({ sort: e.target.value })}>
          <option value="rec">Plus récents</option>
          <option value="asc">Prix croissant</option>
          <option value="desc">Prix décroissant</option>
        </select>
      </div>

      <div className="lst">
        {results.length
          ? results.map((p) => <PropertyCard key={p.id} property={p} onOpen={onOpen} />)
          : <Empty title="Aucun bien trouvé" text="Élargissez votre budget ou retirez un filtre." />}
      </div>
    </>
  );
}
