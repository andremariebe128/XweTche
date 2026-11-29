import { REQUEST_STATUS, REQUEST_STEP, REQUEST_STEPS } from '../../../data/constants';
import { titleOf } from '../../../lib/format';
import { useStore } from '../../../store/StoreContext';
import Icon from '../../../components/Icon';
import Timeline from '../../../components/Timeline';
import Empty from '../../../components/Empty';

// Message de l'agence selon l'avancement de la demande.
const agencyMessage = (r) => ({
  demande: 'Nous avons bien reçu votre demande. Nous vous appelons pour fixer la date ensemble.',
  planifiee: `Visite fixée le ${r.dt}. À bientôt !`,
  faite: 'Merci pour votre visite. Si le bien vous plaît, cliquez sur Louer.',
  louer: 'Votre souhait de louer est enregistré. Nous vous contactons pour le bail.',
}[r.s]);

export default function MessagesPage({ onRent }) {
  const { requests, getProperty } = useStore();
  return (
    <>
      <div className="top">Messages et visites</div>
      {requests.length ? requests.map((r) => (
        <div className="bx" key={r.id}>
          <div className="row">
            <b>{titleOf(getProperty(r.pid))}</b>
            <span className={`bd ${r.s === 'louer' ? 'ok' : ''}`}>{REQUEST_STATUS[r.s]}</span>
          </div>
          <div className="bb"><Icon name="message-circle" /> {agencyMessage(r)}</div>
          <Timeline steps={REQUEST_STEPS} current={REQUEST_STEP[r.s]} />
          {r.s === 'faite' && <button className="bt" style={{ width: '100%' }} onClick={() => onRent(r.id)}><Icon name="key-round" />Louer ce bien</button>}
        </div>
      )) : <Empty title="Aucune visite" text="Demandez une visite depuis la fiche d’un bien : son suivi s’affiche ici." />}
    </>
  );
}
