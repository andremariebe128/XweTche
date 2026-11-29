import { useState } from 'react';
import { tomorrowISO } from '../../../lib/format';
import { useStore } from '../../../store/StoreContext';
import { useToast } from '../../../components/Phone';
import Sheet from '../../../components/Sheet';

// La date choisie est une préférence : l'agence appelle ensuite pour convenir de la date réelle.
export default function VisitSheet({ propertyId, onClose, onDone }) {
  const { requestVisit } = useStore();
  const toast = useToast();
  const [date, setDate] = useState(tomorrowISO());
  const confirm = () => {
    if (!date) return toast('Choisissez une date.');
    requestVisit(propertyId, date);
    toast('Demande envoyée. Nous vous contactons.');
    onDone();
  };
  return (
    <Sheet title="Choisissez une date de visite" onClose={onClose}>
      <div className="fm" style={{ padding: 0 }}>
        <label>Date souhaitée<input type="date" min={tomorrowISO()} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      </div>
      <p style={{ margin: 0, color: 'var(--mut)', fontSize: 13 }}>Nous vous appelons pour fixer la date ensemble.</p>
      <button className="bt" onClick={confirm}>Confirmer la demande</button>
    </Sheet>
  );
}
