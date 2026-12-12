import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, apiFetch } from '../lib/api';
import type { InventoryItem, Product } from '../types';

type Editor = {
  productId: string;
  stock: string;
  price: string;
};

const EMPTY_EDITOR: Editor = { productId: '', stock: '0', price: '0' };

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [editor, setEditor] = useState<Editor>(EMPTY_EDITOR);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [items, catalog] = await Promise.all([
        apiFetch<InventoryItem[]>('/api/inventory'),
        apiFetch<Product[]>('/api/products'),
      ]);
      setInventory(items);
      setProducts(catalog);
      setEditor((current) =>
        current.productId || !catalog[0]
          ? current
          : { ...current, productId: catalog[0].id },
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo cargar el inventario.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const setField = (field: keyof Editor, value: string) => {
    setEditor((current) => ({ ...current, [field]: value }));
  };

  const editItem = (item: InventoryItem) => {
    setEditor({ productId: item.productId, stock: String(item.stock), price: String(item.price) });
    setMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const stock = Number(editor.stock);
    const price = Number(editor.price);
    if (!editor.productId || !Number.isInteger(stock) || stock < 0 || !Number.isFinite(price) || price < 0) {
      setError('Indica un producto, stock entero igual o superior a 0 y precio válido.');
      return;
    }

    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiFetch<InventoryItem>('/api/inventory', {
        method: 'PUT',
        body: JSON.stringify({ productId: editor.productId, stock, price }),
      });
      setMessage('Inventario actualizado correctamente.');
      await load();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'No se pudo guardar el inventario.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="stack">
      <div className="hero">
        <div>
          <p className="eyebrow">Panel de farmacia</p>
          <h1>Inventario</h1>
          <p className="muted">Actualiza el stock y el precio de los productos de tu farmacia.</p>
        </div>
      </div>

      {error && <div className="alert error" role="alert">{error}</div>}
      {message && <div className="alert ok" role="status">{message}</div>}

      <form className="card filters filters-extended" onSubmit={save}>
        <label>
          Producto
          <select value={editor.productId} onChange={(event) => setField('productId', event.target.value)} required>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}{product.ean ? ` · EAN ${product.ean}` : ''}
              </option>
            ))}
          </select>
        </label>
        <label>
          Stock
          <input type="number" min="0" step="1" value={editor.stock} onChange={(event) => setField('stock', event.target.value)} required />
        </label>
        <label>
          Precio (€)
          <input type="number" min="0" step="0.01" value={editor.price} onChange={(event) => setField('price', event.target.value)} required />
        </label>
        <button className="btn" type="submit" disabled={saving || products.length === 0}>
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </form>

      {loading ? (
        <p className="loading">Cargando inventario…</p>
      ) : inventory.length === 0 ? (
        <div className="card muted">Todavía no hay productos en el inventario de esta farmacia.</div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>EAN</th>
                <th>Stock</th>
                <th>Precio</th>
                <th>Actualizado</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {inventory.map((item) => {
                const product = productsById.get(item.productId);
                const lowStock = item.stock <= 5;
                return (
                  <tr key={item.id}>
                    <td>{product?.name ?? item.productId}</td>
                    <td className="mono">{product?.ean ?? '—'}</td>
                    <td><span className={`badge${lowStock ? ' warn' : ' ok'}`}>{item.stock}</span></td>
                    <td>{item.price.toFixed(2)} €</td>
                    <td>{new Date(item.updatedAt).toLocaleString()}</td>
                    <td className="table-actions">
                      <button className="btn small ghost" type="button" onClick={() => editItem(item)}>Editar</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
