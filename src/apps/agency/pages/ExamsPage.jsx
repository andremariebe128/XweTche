import { PROPERTY_STATUS } from '../../../data/constants';
import { fc, titleOf } from '../../../lib/format';
import { useStore } from '../../../store/StoreContext';
import { useToast } from '../../../components/Phone';
import Icon from '../../../components/Icon';
import Empty from '../../../components/Empty';

// Prochaine étape selon le statut courant : envoye -> examen -> controle -> publie.
const NEXT = {
  envoye: { status: 'examen', icon: 'clipboard-check', label: 'Commencer l’examen' },
  examen: { status: 'controle', icon: 'map-pin-check', label: 'Valider et programmer le contrôle' },
  controle: { status: 'publie', icon: 'badge-check', label: 'Contrôle fait : publier' },
};

export default function ExamsPage() {
  const { properties, advanceProperty } = useStore();
  const toast = useToast();
  const list = properties.filter((p) => !p.ex && p.s !== 'publie');
  const go = (p, a) => {
    advanceProperty(p.id, a.status);
    toast(a.status === 'publie' ? 'Bien publié : visible des locataires.' : 'Statut mis à jour.');
  };
  return (
    <>
      <div className="top">Biens à examiner</div>
      {list.length ? list.map((p) => {
        const a = NEXT[p.s];
        return (
          <div className="bx" key={p.id}>
            <div className="row"><b>{titleOf(p)}</b><span className="bd">{PROPERTY_STATUS[p.s]}</span></div>
            <p style={{ margin: '4px 0 10px', color: 'var(--mut)', fontSize: 13 }}>
              {fc(p.p)} FCFA · {p.ch} ch. · {p.el} · {p.ea}{p.eq.length ? ' · ' + p.eq.join(', ') : ''}
            </p>
            <button className="bt k" style={{ width: '100%' }} onClick={() => go(p, a)}><Icon name={a.icon} />{a.label}</button>
          </div>
        );
      }) : <Empty title="Rien à examiner" text="Les biens envoyés par les propriétaires arrivent ici." />}
    </>
  );
}
