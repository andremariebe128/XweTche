import { PAYMENT_METHODS } from '../../../data/constants';
import Icon from '../../../components/Icon';
import Sheet from '../../../components/Sheet';
import PaymentNotice from '../../../components/PaymentNotice';

export default function PaymentSheet({ onClose }) {
  return (
    <Sheet title="Moyens de paiement" onClose={onClose}>
      <PaymentNotice />
      <div className="mn" style={{ margin: 0 }}>
        {PAYMENT_METHODS.map((m) => (
          <button key={m.name}><Icon name={m.icon} />{m.name}<span className="bd" style={{ marginLeft: 'auto' }}>À connecter</span></button>
        ))}
      </div>
      <button className="bt" onClick={onClose}>Fermer</button>
    </Sheet>
  );
}
