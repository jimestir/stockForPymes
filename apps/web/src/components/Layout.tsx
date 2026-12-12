import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import type { UserRole } from '../types';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

// Enlaces públicos: la home es el comparador y se ven también sin sesión.
const PUBLIC_NAV: NavItem[] = [
  { to: '/', label: 'Comparador', end: true },
  { to: '/pharmacies', label: 'Farmacias' },
];

// Navegación por rol. Es una función para poder usar el contador del carrito
// en la etiqueta sin romper la configuración centralizada.
const ROLE_NAV: Record<UserRole, (cartCount: number) => NavItem[]> = {
  CLIENT: (cartCount) => [
    ...PUBLIC_NAV,
    { to: '/cart', label: cartCount > 0 ? `Carrito (${cartCount})` : 'Carrito' },
    { to: '/reservations', label: 'Mis reservas' },
  ],
  PHARMACY: () => [
    ...PUBLIC_NAV,
    { to: '/inventory', label: 'Inventario' },
    { to: '/live', label: 'En vivo' },
    { to: '/reservations', label: 'Reservas' },
  ],
  ADMIN: () => [
    ...PUBLIC_NAV,
    { to: '/admin/pharmacies', label: 'Moderación' },
    { to: '/reservations', label: 'Reservas' },
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const { count, clearAll } = useCart();
  const navigate = useNavigate();
  const navItems = user ? ROLE_NAV[user.role](count) : PUBLIC_NAV;

  const handleLogout = () => {
    logout();
    clearAll();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          Medifinder
        </Link>
        <nav className="nav">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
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
