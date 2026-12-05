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
          Sprint 9 completado: registro, login y sesión persistente (al recargar la
          página se valida el token con <code>GET /api/auth/me</code>). El buscador y
          el comparador llegan en el Sprint 10; los enlaces de la barra de navegación
          se activarán con sus respectivos sprints.
        </p>
      </div>
    </section>
  );
}
