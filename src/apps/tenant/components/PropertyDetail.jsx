import { REQUEST_STATUS } from '../../../data/constants';
import { fc, gradientFor, titleOf } from '../../../lib/format';
import { useStore } from '../../../store/StoreContext';
import { useToast } from '../../../components/Phone';
import { HeartButton } from '../../../components/PropertyCard';
import Icon from '../../../components/Icon';

// Fiche d'un bien. Le bouton du bas dépend de l'avancement de la demande de visite.
export default function PropertyDetail({ id, onBack, onAsk, onRent, onMessages }) {
  const { getProperty, requests } = useStore();
  const toast = useToast();
  const p = getProperty(id);
  const req = requests.find((r) => r.pid === id);

  let action;
  if (!req) action = <button className="bt" onClick={onAsk}><Icon name="calendar-plus" />Demander une visite</button>;
  else if (req.s === 'faite') action = <button className="bt" onClick={() => onRent(req.id)}><Icon name="key-round" />Louer ce bien</button>;
  else action = <button className="bt o" onClick={onMessages}>{REQUEST_STATUS[req.s]}</button>;

  return (
    <div className="ov">
      <div className="dh" style={{ background: gradientFor(p.id) }}>
        <button className="rb" aria-label="Retour" onClick={onBack}><Icon name="arrow-left" /></button>
        <HeartButton property={p} />
        <button className="hb" style={{ right: 62, color: '#1F2937' }} aria-label="Partager" onClick={() => toast('Lien de l’annonce copié')}><Icon name="share-2" /></button>
        <svg className="big" aria-hidden="true"><use href="#m" /></svg>
      </div>
      <div className="v">
        <div className="db">
          <span className="bd ok"><Icon name="badge-check" />{p.ex ? 'Exemple · ' : ''}Vérifié sur place</span>
          <h2 style={{ marginTop: 10 }}>{titleOf(p)}</h2>
          <p style={{ margin: '4px 0', color: 'var(--mut)', display: 'flex', gap: 4, alignItems: 'center' }}><Icon name="map-pin" />{p.q}, {p.v}</p>
          <div className="sp">
            <div><b>{p.ch}</b>Chambre{p.ch > 1 ? 's' : ''}</div>
            <div><b>{p.cau} mois</b>Caution</div>
            <div><b>{p.el.split(' ')[1]}</b>Compteur</div>
          </div>
          <b>Équipements</b>
          <div className="am"><span>{p.el}</span><span>{p.ea}</span>{p.eq.map((x) => <span key={x}>{x}</span>)}</div>
          <b>Coût à l’entrée</b>
          <div className="bx sum" style={{ margin: '8px 0 16px' }}>
            <div><span>Premier loyer</span><span>{fc(p.p)}</span></div>
            <div><span>Caution ({p.cau} mois)</span><span>{fc(p.p * p.cau)}</span></div>
            <div><span>Total estimé</span><span>{fc(p.p * (p.cau + 1))} FCFA</span></div>
          </div>
          <div className="ow">
            <div className="av"><Icon name="shield-check" /></div>
            <div><b>Géré par xwé tché</b><br /><small style={{ color: 'var(--mut)' }}>Visite organisée avec notre équipe</small></div>
          </div>
        </div>
      </div>
      <div className="bar">
        <div><small>Loyer / mois</small><strong>{fc(p.p)} FCFA</strong></div>
        {action}
      </div>
    </div>
  );
}
