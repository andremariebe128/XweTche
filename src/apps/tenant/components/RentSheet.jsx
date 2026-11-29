import { fc, titleOf } from '../../../lib/format';
import { useStore } from '../../../store/StoreContext';
import { useToast } from '../../../components/Phone';
import Icon from '../../../components/Icon';
import Sheet from '../../../components/Sheet';
import PaymentNotice from '../../../components/PaymentNotice';

// "Louer" enregistre seulement le souhait de louer. Aucun paiement n'est simulé.
export default function RentSheet({ requestId, onClose }) {
  const { requests, getProperty, requestRent } = useStore();
  const toast = useToast();
  const p = getProperty(requests.find((r) => r.id === requestId).pid);
  const confirm = () => { requestRent(requestId); toast('Souhait enregistré. L’agence vous contacte.'); onClose(); };
  return (
    <Sheet title="Louer ce bien" onClose={onClose}>
      <div className="sum">
        <div><span>{titleOf(p)}</span><span /></div>
        <div><span>Premier loyer</span><span>{fc(p.p)}</span></div>
        <div><span>Caution ({p.cau} mois)</span><span>{fc(p.p * p.cau)}</span></div>
      </div>
      <PaymentNotice>Le paiement réel n’est pas encore activé. Votre souhait est transmis à l’agence, qui finalise le bail.</PaymentNotice>
      <button className="bt" onClick={confirm}><Icon name="key-round" />Confirmer mon souhait de louer</button>
    </Sheet>
  );
}
