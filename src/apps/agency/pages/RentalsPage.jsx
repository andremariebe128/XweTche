import { fc, titleOf } from '../../../lib/format';
import { useStore } from '../../../store/StoreContext';
import PaymentNotice from '../../../components/PaymentNotice';
import Empty from '../../../components/Empty';

export default function RentalsPage() {
  const { requests, getProperty } = useStore();
  const list = requests.filter((r) => r.s === 'louer');
  return (
    <>
      <div className="top">Locations</div>
      {list.length ? list.map((r) => {
        const p = getProperty(r.pid);
        return (
          <div className="bx" key={r.id}>
            <div className="row"><b>{titleOf(p)}</b><span className="bd ok">Souhait de louer</span></div>
            <div className="sum" style={{ marginTop: 8 }}>
              <div><span>Premier loyer</span><span>{fc(p.p)}</span></div>
              <div><span>Caution</span><span>{fc(p.p * p.cau)}</span></div>
            </div>
            <PaymentNotice>Bail à finaliser avec le locataire. Paiement réel non activé.</PaymentNotice>
          </div>
        );
      }) : <Empty title="Aucun souhait de location" text="Quand un locataire clique sur Louer après sa visite, le dossier arrive ici." />}
    </>
  );
}
