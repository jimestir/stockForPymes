import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

// Navegación según rol. Los enlaces de los sprints 10–14 apuntan a rutas que
// aún no existen; hasta entonces el catch-all de App redirige a "/".
const NAV_BY_ROLE: Record<UserRole, Array<{ to: string; label: string }>> = {
  CLIENT: [
    { to: '/', label: 'Inicio' },
    { to: '/search', label: 'Buscar' },
    { to: '/cart', label: 'Carrito' },
    { to: '/reservations', label: 'Mis reservas' },
  ],
  PHARMACY: [
    { to: '/', label: 'Inicio' },
    { to: '/inventory', label: 'Inventario' },
    { to: '/live', label: 'En vivo' },
  ],
  ADMIN: [
    { to: '/', label: 'Inicio' },
    { to: '/admin/pharmacies', label: 'Farmacias' },
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          Stock for PYMEs
        </Link>
        <nav className="nav">
          {user &&
            NAV_BY_ROLE[user.role].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                {item.label}
              </NavLink>
            ))}
        </nav>
        <div className="auth-box">
          {user ? (
            <>
              <span className="user-chip">
                {user.name} · {user.role}
              </span>
              <button type="button" className="btn ghost" onClick={handleLogout}>
                Salir
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Entrar</NavLink>
              <NavLink to="/register" className="btn">
                Registro
              </NavLink>
            </>
          )}
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">Equipo 7 · DAW Intermodular · ROPO farmacias</footer>
    </div>
  );
}
