import { useState } from 'react';
import { PROPERTY_STATUS, PROPERTY_STEP, PROPERTY_STEPS } from '../../../data/constants';
import { titleOf } from '../../../lib/format';
import { toggleTheme } from '../../../lib/theme';
import { useStore } from '../../../store/StoreContext';
import { useToast } from '../../../components/Phone';
import Icon from '../../../components/Icon';
import Timeline from '../../../components/Timeline';
import Empty from '../../../components/Empty';

export default function ProfilePage({ onPayment }) {
  const { properties, favorites, requests, alert, toggleAlert } = useStore();
  const toast = useToast();
  const [role, setRole] = useState('loc');
  const owner = role === 'pro';
  const mine = properties.filter((p) => !p.ex);   // biens déposés par l'utilisateur
  const stats = owner
    ? [[mine.length, 'Biens déposés'], [mine.filter((p) => p.s === 'publie').length, 'Publiés'], [mine.filter((p) => p.s !== 'publie').length, 'En attente']]
    : [[favorites.length, 'Favoris'], [requests.length, 'Visites'], [requests.filter((r) => r.s === 'louer').length, 'Souhaits']];

  return (
    <>
      <div className="top">Mon compte</div>
      <div className="ow" style={{ margin: '4px 20px 14px' }}>
        <div className="av"><Icon name="user-round" /></div>
        <div style={{ flex: 1 }}><b>Invité</b><br /><small style={{ color: 'var(--mut)' }}>Connexion par numéro de téléphone</small></div>
      </div>
      <div className="seg">
        <button className={!owner ? 'on' : ''} onClick={() => setRole('loc')}>Locataire</button>
        <button className={owner ? 'on' : ''} onClick={() => setRole('pro')}>Propriétaire</button>
      </div>
      <div className="st">{stats.map(([n, l]) => <div key={l}><b>{n}</b>{l}</div>)}</div>

      {owner ? (
        <div className="bx">
          <h4>Mes biens</h4>
          <p style={{ margin: 0, color: 'var(--mut)', fontSize: 13 }}>Un bien n’est visible qu’après validation par l’agence.</p>
          {mine.length ? mine.map((p) => (
            <div key={p.id} style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
              <div className="row"><b>{titleOf(p)}</b><span className={`bd ${p.s === 'publie' ? 'ok' : ''}`}>{PROPERTY_STATUS[p.s]}</span></div>
              <Timeline steps={PROPERTY_STEPS} current={PROPERTY_STEP[p.s]} />
            </div>
          )) : <Empty title="Aucun bien" text="Touchez le bouton + pour déposer votre premier bien." />}
        </div>
      ) : (
        <div className="mn">
          <button onClick={() => { toggleAlert(); toast(alert ? 'Alerte retirée' : 'Alerte créée.'); }}>
            <Icon name="bell-ring" />Alerte de recherche
            <span className={`bd ${alert ? 'ok' : 'n'}`} style={{ marginLeft: 'auto' }}>{alert ? 'Activée' : 'Désactivée'}</span>
          </button>
          <button onClick={onPayment}><Icon name="wallet" />Moyens de paiement<Icon name="chevron-right" /></button>
          <button onClick={toggleTheme}><Icon name="sun-moon" />Thème clair / sombre</button>
        </div>
      )}
    </>
  );
}
