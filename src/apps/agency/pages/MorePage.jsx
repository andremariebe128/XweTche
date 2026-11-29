import { AGENCY_ROLES } from '../../../data/constants';
import { useStore } from '../../../store/StoreContext';
import PaymentNotice from '../../../components/PaymentNotice';

export default function MorePage() {
  const { log } = useStore();
  return (
    <>
      <div className="top">Plus</div>
      <div className="bx">
        <h4>Rôles et accès</h4>
        {AGENCY_ROLES.map(([name, desc]) => (
          <div key={name} style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}><b>{name}</b><br /><small style={{ color: 'var(--mut)' }}>{desc}</small></div>
        ))}
      </div>
      <div className="bx"><h4>Paiements</h4><PaymentNotice>Aucun prestataire connecté. Moyens prévus : MTN Mobile Money, Moov Money, Celtiis Cash, Visa et Mastercard.</PaymentNotice></div>
      <div className="bx">
        <h4>Journal d’audit</h4>
        {log.length ? log.map((l, i) => (
          <div className="row" key={i} style={{ padding: '6px 0', borderTop: '1px solid var(--line)' }}>
            <span>{l.m}</span><span style={{ color: 'var(--mut)', fontSize: 12 }}>{l.t}</span>
          </div>
        )) : <p style={{ margin: 0, color: 'var(--mut)' }}>Aucune action pour l’instant.</p>}
      </div>
    </>
  );
}
