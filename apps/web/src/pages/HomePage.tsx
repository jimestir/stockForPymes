import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();

  return (
    <section className="stack">
      <div className="hero">
        <div>
          <p className="eyebrow">ROPO · Research Online, Purchase Offline</p>
          <h1>Hola, {user?.name}</h1>
          <p className="muted">
            Sesión iniciada como <strong>{user?.email}</strong> con rol{' '}
            <span className="badge">{user?.role}</span>
          </p>
        </div>
      </div>
      <div className="card">
        <p className="muted">
          Tu sesión se mantiene al recargar la página. Muy pronto podrás buscar
          productos, comparar precios entre farmacias y reservarlos para recogerlos
          y pagarlos en la farmacia.
        </p>
      </div>
    </section>
  );
}
