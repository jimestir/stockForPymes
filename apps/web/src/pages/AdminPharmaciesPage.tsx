import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiFetch } from '../lib/api';
import type { Pharmacy, PharmacyStatus } from '../types';

type FilterStatus = 'ALL' | PharmacyStatus;

type PharmacyForm = {
  name: string;
  address: string;
  cp: string;
  phone: string;
  lat: string;
  lng: string;
};

const EMPTY_FORM: PharmacyForm = {
  name: '',
  address: '',
  cp: '',
  phone: '',
  lat: '',
  lng: '',
};

const statuses: PharmacyStatus[] = ['PENDING', 'APPROVED', 'REJECTED'];

function statusClass(status: PharmacyStatus) {
  return status === 'APPROVED' ? 'ok' : status === 'PENDING' ? 'warn' : '';
}

export default function AdminPharmaciesPage() {
  const [items, setItems] = useState<Pharmacy[]>([]);
  const [filter, setFilter] = useState<FilterStatus>('ALL');
  const [form, setForm] = useState<PharmacyForm>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async (status: FilterStatus) => {
    setLoading(true);
    setError(null);
    try {
      const query = status === 'ALL' ? '' : `?status=${status}`;
      setItems(await apiFetch<Pharmacy[]>(`/api/pharmacies${query}`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudieron cargar las farmacias.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  const setField = (field: keyof PharmacyForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const createPharmacy = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiFetch<Pharmacy>('/api/pharmacies', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          address: form.address.trim(),
          cp: form.cp.trim(),
          phone: form.phone.trim() || undefined,
          lat: form.lat.trim() ? Number(form.lat) : undefined,
          lng: form.lng.trim() ? Number(form.lng) : undefined,
          status: 'PENDING',
        }),
      });
      setForm(EMPTY_FORM);
      setMessage('Farmacia creada como pendiente de aprobación.');
      setFilter('ALL');
      await load('ALL');
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'No se pudo crear la farmacia.');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (pharmacy: Pharmacy, status: PharmacyStatus) => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiFetch<Pharmacy>(`/api/pharmacies/${pharmacy.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setMessage(`${pharmacy.name}: estado actualizado a ${status}.`);
      await load(filter);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'No se pudo actualizar el estado.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="stack">
      <div className="hero">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Farmacias</h1>
          <p className="muted">Da de alta y modera las farmacias de la plataforma.</p>
        </div>
      </div>

      {error && <div className="alert error" role="alert">{error}</div>}
      {message && <div className="alert ok" role="status">{message}</div>}

      <form className="card admin-form" onSubmit={createPharmacy}>
        <h2>Nueva farmacia</h2>
        <div className="admin-grid">
          <label>Nombre<input value={form.name} onChange={(event) => setField('name', event.target.value)} required /></label>
          <label>Dirección<input value={form.address} onChange={(event) => setField('address', event.target.value)} required /></label>
          <label>CP<input value={form.cp} onChange={(event) => setField('cp', event.target.value)} required /></label>
          <label>Teléfono<input value={form.phone} onChange={(event) => setField('phone', event.target.value)} /></label>
          <label>Latitud<input type="number" step="any" value={form.lat} onChange={(event) => setField('lat', event.target.value)} /></label>
          <label>Longitud<input type="number" step="any" value={form.lng} onChange={(event) => setField('lng', event.target.value)} /></label>
        </div>
        <div className="admin-actions"><button className="btn" type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Crear farmacia'}</button></div>
      </form>

      <div className="card filters">
        <label>
          Filtrar por estado
          <select value={filter} onChange={(event) => setFilter(event.target.value as FilterStatus)}>
            <option value="ALL">Todas</option>
            {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
      </div>

      {loading ? <p className="loading">Cargando farmacias…</p> : items.length === 0 ? (
        <div className="card muted">No hay farmacias para el filtro seleccionado.</div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Farmacia</th><th>Dirección</th><th>CP</th><th>Estado</th><th>Moderación</th></tr></thead>
            <tbody>
              {items.map((pharmacy) => (
                <tr key={pharmacy.id}>
                  <td><strong>{pharmacy.name}</strong><br /><span className="muted">{pharmacy.phone ?? 'Sin teléfono'}</span></td>
                  <td>{pharmacy.address}</td><td>{pharmacy.cp}</td>
                  <td><span className={`badge ${statusClass(pharmacy.status)}`}>{pharmacy.status}</span></td>
                  <td className="table-actions">
                    <select aria-label={`Estado de ${pharmacy.name}`} value={pharmacy.status} onChange={(event) => void updateStatus(pharmacy, event.target.value as PharmacyStatus)} disabled={saving}>
                      {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card muted">
        La creación de cuentas PHARMACY requiere el endpoint <code>POST /api/pharmacies/:id/users</code>, que todavía no está disponible en la API actual.
      </div>
    </section>
  );
}
