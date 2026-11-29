import { useStore } from '../../../store/StoreContext';
import { toggleTheme } from '../../../lib/theme';
import { LogoMark } from '../../../components/Logo';
import Icon from '../../../components/Icon';
import Empty from '../../../components/Empty';

export default function DashboardPage() {
  const { properties, requests, log } = useStore();
  const stats = [
    ['Biens à examiner', properties.filter((p) => !p.ex && p.s !== 'publie').length],
    ['Visites à organiser', requests.filter((r) => r.s === 'demande' || r.s === 'planifiee').length],
    ['Biens publiés', properties.filter((p) => p.s === 'publie').length],
    ['Souhaits de louer', requests.filter((r) => r.s === 'louer').length],
  ];
  return (
    <>
      <div className="hd">
        <div className="row">
          <div><small>Espace réservé</small><div className="lg"><LogoMark /><h1>agence</h1></div></div>
          <button className="ib" aria-label="Changer de thème" onClick={toggleTheme}><Icon name="sun-moon" /></button>
        </div>
        <p style={{ margin: '12px 0 0', fontWeight: 500 }}>Rien n’est publié sans votre validation.</p>
      </div>
      <div className="st q" style={{ marginTop: -24, position: 'relative', zIndex: 2 }}>
        {stats.map(([l, n]) => <div key={l}><b>{n}</b>{l}</div>)}
      </div>
      <div className="bx">
        <h4>Activité récente</h4>
        {log.length ? log.slice(0, 6).map((l, i) => (
          <div className="row" key={i} style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}>
            <span>{l.m}</span><span style={{ color: 'var(--mut)', fontSize: 12 }}>{l.t}</span>
          </div>
        )) : <Empty title="Aucune activité" text="Les dépôts de biens et demandes de visite apparaissent ici." />}
      </div>
    </>
  );
}
