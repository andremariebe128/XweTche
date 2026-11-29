import { useStore } from '../../../store/StoreContext';
import PropertyCard from '../../../components/PropertyCard';
import Empty from '../../../components/Empty';

export default function FavoritesPage({ onOpen }) {
  const { properties, favorites } = useStore();
  const list = properties.filter((p) => favorites.includes(p.id) && p.s === 'publie');
  return (
    <>
      <div className="top">Mes favoris</div>
      {list.length
        ? <div className="lst">{list.map((p) => <PropertyCard key={p.id} property={p} onOpen={onOpen} />)}</div>
        : <Empty title="Aucun favori" text="Touchez le cœur d’un bien pour le retrouver ici." />}
    </>
  );
}
