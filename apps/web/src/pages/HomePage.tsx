import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { ApiError, apiFetch } from '../lib/api';
import type { Category, Product, SearchResultRow } from '../types';

type Sort = 'price_asc' | 'price_desc';

export default function HomePage() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const [q, setQ] = useState('');
  const [cp, setCp] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sort, setSort] = useState<Sort>('price_asc');
  const [categories, setCategories] = useState<Category[]>([]);
  const [rows, setRows] = useState<SearchResultRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const isClient = user?.role === 'CLIENT';

  useEffect(() => {
    apiFetch<Product[]>('/api/products')
      .then((products) => {
        const unique = new Map<string, Category>();
        for (const product of products) {
          if (product.category) {
            unique.set(product.category.id, product.category);
          }
        }
        setCategories([...unique.values()].sort((a, b) => a.name.localeCompare(b.name)));
      })
      .catch(() => setCategories([]));
  }, []);

  const canReserve = useMemo(() => user?.role === 'CLIENT', [user]);

  const onSearch = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (cp.trim()) params.set('cp', cp.trim());
      if (categoryId) params.set('categoryId', categoryId);
      params.set('sort', sort);
      const data = await apiFetch<SearchResultRow[]>(`/api/search?${params.toString()}`);
      setRows(data);
      if (data.length === 0) {
        setMessage('Sin resultados para esa búsqueda.');
      }
    } catch (cause) {
      setRows([]);
      setError(cause instanceof ApiError ? cause.message : 'No se pudo realizar la búsqueda.');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (row: SearchResultRow) => {
    if (!isClient) {
      setError('Debes iniciar sesión como cliente para añadir al carrito.');
      return;
    }
    if (row.stock < 1) {
      setError('No hay stock disponible en esa farmacia.');
      return;
    }
    if (row.requiresPrescription) {
      setError('Este producto requiere receta y no se puede reservar.');
      return;
    }
    setError(null);
    addItem(row, 1);
    setMessage(`Añadido al carrito: ${row.productName} (${row.pharmacyName}).`);
  };

  return (
    <section className="stack">
      <div className="hero">
        <div>
          <p className="eyebrow">ROPO · Research Online, Purchase Offline</p>
          <h1>Compara stock y precios de farmacias locales</h1>
          <p className="muted">
            Busca por producto o código postal, ordena por precio y añade al carrito lo que
            quieras recoger en la farmacia.
          </p>
        </div>
        {!user && (
          <div className="hero-actions">
            <Link className="btn" to="/login">
              Entrar
            </Link>
            <Link className="btn ghost" to="/register">
              Crear cuenta
            </Link>
          </div>
        )}
      </div>

      <form className="card filters filters-extended" onSubmit={onSearch}>
        <label>
          Producto
          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="ej. paracetamol, vitamina… (vacío = todos)"
          />
        </label>
        <label>
          Categoría
          <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">Todas las categorías</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Código postal
          <input value={cp} onChange={(event) => setCp(event.target.value)} placeholder="28013" />
        </label>
        <label>
          Orden precio
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            <option value="price_asc">Menor a mayor</option>
            <option value="price_desc">Mayor a menor</option>
          </select>
        </label>
        <button className="btn" type="submit" disabled={loading}>
          {loading ? 'Buscando…' : 'Comparar'}
        </button>
      </form>

      {error && (
        <div className="alert error" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="alert ok" role="status">
          {message}
        </div>
      )}

      {!user && (
        <p className="muted">
          Puedes comparar precios sin iniciar sesión. Para añadir productos al carrito necesitas
          una cuenta de cliente.
        </p>
      )}
      {user && !canReserve && (
        <p className="muted">
          El carrito solo está disponible para cuentas de cliente.
        </p>
      )}

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Producto</th>
              <th>Farmacia</th>
              <th>CP</th>
              <th>Stock</th>
              <th>Precio</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.pharmacyId}-${row.productId}`}>
                <td>
                  {row.productName}
                  {row.requiresPrescription && (
                    <span className="badge warn badge-inline">Requiere receta</span>
                  )}
                </td>
                <td>{row.pharmacyName}</td>
                <td>{row.cp}</td>
                <td>
                  <span className={row.stock > 0 ? 'badge ok' : 'badge warn'}>{row.stock}</span>
                </td>
                <td>{row.price.toFixed(2)} €</td>
                <td>
                  <button
                    type="button"
                    className="btn small"
                    disabled={row.stock < 1 || row.requiresPrescription || !canReserve}
                    title={
                      row.requiresPrescription
                        ? 'Este producto requiere receta'
                        : !canReserve
                          ? 'Solo los clientes pueden añadir al carrito'
                          : undefined
                    }
                    onClick={() => addToCart(row)}
                  >
                    Al carrito
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && !loading && (
              <tr>
                <td colSpan={6} className="muted center">
                  Ejecuta una búsqueda para comparar stock y precios entre farmacias.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
