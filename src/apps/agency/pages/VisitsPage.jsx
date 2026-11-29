import { useState } from 'react';
import { REQUEST_STATUS } from '../../../data/constants';
import { titleOf, todayISO } from '../../../lib/format';
import { useStore } from '../../../store/StoreContext';
import { useToast } from '../../../components/Phone';
import Icon from '../../../components/Icon';
import Empty from '../../../components/Empty';

function VisitCard({ request: r }) {
  const { getProperty, planVisit, markVisitDone } = useStore();
  const toast = useToast();
  const [date, setDate] = useState('');
  const save = () => (date ? planVisit(r.id, date) : toast('Choisissez la date convenue.'));
  return (
    <div className="bx">
      <div className="row"><b>{titleOf(getProperty(r.pid))}</b><span className="bd">{REQUEST_STATUS[r.s]}</span></div>
      <p style={{ margin: '4px 0 10px', color: 'var(--mut)', fontSize: 13 }}>Date souhaitée par le locataire : {r.d}</p>
      {r.s === 'demande' ? (
        <div className="fm" style={{ padding: 0 }}>
          <label>Date convenue après appel<input type="date" min={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <button className="bt k" onClick={save}><Icon name="phone-call" />Enregistrer la date convenue</button>
        </div>
      ) : (
        <>
          <p style={{ margin: '0 0 10px' }}>Date convenue : <b>{r.dt}</b></p>
          <button className="bt k" style={{ width: '100%' }} onClick={() => markVisitDone(r.id)}><Icon name="circle-check" />Visite effectuée</button>
        </>
      )}
    </div>
  );
}

export default function VisitsPage() {
  const { requests } = useStore();
  const list = requests.filter((r) => r.s === 'demande' || r.s === 'planifiee');
  return (
    <>
      <div className="top">Visites à organiser</div>
      {list.length ? list.map((r) => <VisitCard key={r.id} request={r} />) : <Empty title="Aucune visite à organiser" text="Les demandes des locataires arrivent ici." />}
    </>
  );
}
