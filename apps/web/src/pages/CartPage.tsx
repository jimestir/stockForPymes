import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const { user } = useAuth();
  const { byPharmacy, setQuantity, removeItem, clearPharmacy, count } = useCart();

  if (user?.role !== 'CLIENT') {
    return (
      <section className="stack">
        <h1>Carrito</h1>
        <p className="muted">Debes iniciar sesión como cliente para usar el carrito.</p>
        <Link className="btn" to="/login">
          Entrar
        </Link>
      </section>
    );
  }

  return (
    <section className="stack">
      <div className="hero">
        <div>
          <p className="eyebrow">Carrito</p>
          <h1>Tu carrito</h1>
          <p className="muted">
            Ajusta las cantidades y revisa el total estimado por farmacia. La confirmación de la
            reserva llegará en el Sprint 12.
          </p>
        </div>
      </div>

      {count === 0 ? (
        <div className="card">
          <p className="muted center">El carrito está vacío.</p>
          <p className="center">
            <Link to="/">Ir al comparador</Link>
          </p>
        </div>
      ) : (
        [...byPharmacy.entries()].map(([pharmacyId, list]) => {
          const name = list[0]?.pharmacyName ?? pharmacyId.slice(0, 8);
          const total = list.reduce((sum, item) => sum + item.price * item.quantity, 0);
          return (
            <div key={pharmacyId} className="card stack">
              <div className="cart-group-head">
                <div>
                  <h2>{name}</h2>
                  <p className="muted">
                    {list.length} producto{list.length === 1 ? '' : 's'} · CP {list[0]?.cp ?? '—'}
                  </p>
                </div>
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn ghost small"
                    onClick={() => clearPharmacy(pharmacyId)}
                  >
                    Vaciar
                  </button>
                  <button
                    type="button"
                    className="btn small"
                    disabled
                    title="La reserva se habilitará en el Sprint 12"
                  >
                    Reservar (Sprint 12)
                  </button>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Precio</th>
                      <th>Cant.</th>
                      <th>Subtotal</th>
                      <th aria-label="Acciones" />
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((item) => (
                      <tr key={`${item.pharmacyId}-${item.productId}`}>
                        <td>{item.productName}</td>
                        <td>{item.price.toFixed(2)} €</td>
                        <td>
                          <input
                            className="qty-input"
                            type="number"
                            min={1}
                            max={item.stock}
                            value={item.quantity}
                            onChange={(event) =>
                              setQuantity(
                                item.pharmacyId,
                                item.productId,
                                Number(event.target.value) || 0,
                              )
                            }
                          />
                          <span className="muted qty-stock">/ {item.stock}</span>
                        </td>
                        <td>{(item.price * item.quantity).toFixed(2)} €</td>
                        <td>
                          <button
                            type="button"
                            className="btn small ghost danger-text"
                            onClick={() => removeItem(item.pharmacyId, item.productId)}
                          >
                            Quitar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="cart-total">
                Total estimado: <strong>{total.toFixed(2)} €</strong>
              </p>
            </div>
          );
        })
      )}
    </section>
  );
}
