import { ELECTRICITY, WATER } from '../../../data/constants';
import { fc } from '../../../lib/format';
import Sheet from '../../../components/Sheet';
import ChipGroup from '../../../components/ChipGroup';

export default function FiltersSheet({ filters: f, setFilters, onClose }) {
  const set = (patch) => setFilters((x) => ({ ...x, ...patch }));
  return (
    <Sheet title="Filtres" onClose={onClose}>
      <div className="fm" style={{ padding: 0 }}>
        <label>Budget maximum : {fc(f.maxp)} FCFA
          <input type="range" min="15000" max="300000" step="5000" value={f.maxp} aria-label="Budget maximum" onChange={(e) => set({ maxp: +e.target.value })} />
        </label>
        <label>Chambres minimum
          <select value={f.minb} onChange={(e) => set({ minb: +e.target.value })}>{[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select>
        </label>
        <label>Électricité (courant)
          <ChipGroup options={['Tous', ...ELECTRICITY]} value={f.el || 'Tous'} onChange={(v) => set({ el: v === 'Tous' ? '' : v })} />
        </label>
        <label>Eau
          <ChipGroup options={['Tous', ...WATER]} value={f.ea || 'Tous'} onChange={(v) => set({ ea: v === 'Tous' ? '' : v })} />
        </label>
      </div>
      <button className="bt" onClick={onClose}>Voir les biens</button>
    </Sheet>
  );
}
