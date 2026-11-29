import { useState } from 'react';
import { CATEGORIES, CITIES, ELECTRICITY, EXTRAS, WATER } from '../../../data/constants';
import { useStore } from '../../../store/StoreContext';
import { useToast } from '../../../components/Phone';
import Icon from '../../../components/Icon';
import ChipGroup from '../../../components/ChipGroup';

const EMPTY = { ty: 'Chambre-salon', v: 'Cotonou', q: '', p: '', cau: 2, ch: 1, el: ELECTRICITY[0], ea: WATER[0], eq: [] };

// Dépôt d'un bien en 2 étapes. Le bien part en statut "envoye" : invisible des locataires
// tant que l'agence ne l'a pas examiné, visité puis publié.
export default function AddPropertyFlow({ onClose, onTrack }) {
  const { submitProperty } = useStore();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [d, setD] = useState(EMPTY);
  const set = (patch) => setD((x) => ({ ...x, ...patch }));
  const toggleExtra = (k) => set({ eq: d.eq.includes(k) ? d.eq.filter((e) => e !== k) : [...d.eq, k] });

  const next = () => {
    if (!d.q.trim() || !(+d.p > 0)) return toast('Indiquez le quartier et le loyer.');
    setStep(1);
  };
  const send = () => { submitProperty({ ...d, q: d.q.trim(), p: +d.p }); setStep(2); };

  if (step === 2) {
    return (
      <div className="ov">
        <div className="v" style={{ textAlign: 'center' }}>
          <div className="pop"><Icon name="send" /></div>
          <h2 style={{ margin: 0, fontWeight: 800 }}>Bien envoyé</h2>
          <p style={{ color: 'var(--mut)', padding: '8px 30px' }}>Il n’est pas encore visible. Il le sera après examen et visite de contrôle par notre équipe.</p>
          <div style={{ padding: '0 20px', display: 'grid', gap: 10 }}>
            <button className="bt" onClick={onTrack}>Suivre mon bien</button>
            <button className="bt o" onClick={onClose}>Fermer</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ov">
      <div className="top"><button className="rb" aria-label="Fermer" onClick={onClose}><Icon name="x" /></button>Ajouter un bien</div>
      <div style={{ padding: '0 20px 8px', color: 'var(--mut)', fontSize: 13, fontWeight: 500 }}>Étape {step + 1} sur 2 · {step ? 'Équipements et envoi' : 'Le bien'}</div>
      <div className="v">
        <div className="fm">
          {step === 0 ? (
            <>
              <div className="g2">
                <label>Type<select value={d.ty} onChange={(e) => set({ ty: e.target.value })}>{CATEGORIES.slice(1).map((c) => <option key={c}>{c}</option>)}</select></label>
                <label>Ville<select value={d.v} onChange={(e) => set({ v: e.target.value })}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
              </div>
              <label>Quartier<input value={d.q} placeholder="Ex. Cadjèhoun" onChange={(e) => set({ q: e.target.value })} /></label>
              <div className="g2">
                <label>Loyer mensuel (FCFA)<input type="number" inputMode="numeric" min="0" placeholder="85000" value={d.p} onChange={(e) => set({ p: e.target.value })} /></label>
                <label>Caution (mois)<select value={d.cau} onChange={(e) => set({ cau: +e.target.value })}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n}>{n}</option>)}</select></label>
              </div>
              <label>Chambres<select value={d.ch} onChange={(e) => set({ ch: +e.target.value })}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
              <button className="bt" onClick={next}>Continuer</button>
            </>
          ) : (
            <>
              <label>Électricité (courant)<ChipGroup options={ELECTRICITY} value={d.el} onChange={(el) => set({ el })} /></label>
              <label>Eau<ChipGroup options={WATER} value={d.ea} onChange={(ea) => set({ ea })} /></label>
              <label>Autres équipements
                <div className="ch" style={{ padding: 0, flexWrap: 'wrap' }}>
                  {EXTRAS.map((x) => <button key={x} className={`chip ${d.eq.includes(x) ? 'on' : ''}`} onClick={() => toggleExtra(x)}>{x}</button>)}
                </div>
              </label>
              <label>Photos du bien<input type="file" accept="image/*" multiple /></label>
              <div className="al"><Icon name="eye-off" /><div>Votre bien reste invisible tant que l’agence ne l’a pas validé.</div></div>
              <button className="bt" onClick={send}><Icon name="send" />Envoyer pour examen</button>
              <button className="bt o" onClick={() => setStep(0)}>Retour</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
