import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  cancelReservationGroup,
  listReservationGroups,
  pickupReservationGroup,
  reservationErrorMessage
} from '../lib/reservations';
import type {
  ReservationGroup,
  ReservationGroupStatus,
  ReservationStatus
} from '../types';

const GROUP_STATUS_LABEL: Record<ReservationGroupStatus, string> = {
  CONFIRMED: 'Confirmada',
  PARTIALLY_PICKED_UP: 'Parcialmente recogida',
  PICKED_UP: 'Recogida',
  CANCELLED: 'Cancelada',
  EXPIRED: 'Expirada'
};

const ITEM_STATUS_LABEL: Record<ReservationStatus, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmada',
  CANCELLED: 'Cancelada',
  EXPIRED: 'Expirada',
  PICKED_UP: 'Recogida',
  NOT_PICKED_UP: 'No recogida'
};

const EMPTY_SELECTION = new Set<string>();

function isActiveItem(status: ReservationStatus): boolean {
  return status === 'CONFIRMED' || status === 'PENDING';
}

function isActiveGroup(status: ReservationGroupStatus): boolean {
  return status === 'CONFIRMED' || status === 'PARTIALLY_PICKED_UP';
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    return `${hours}:${String(minutes % 60).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function badgeClass(status: string): string {
  if (status === 'CONFIRMED' || status === 'PICKED_UP') {
    return 'ok';
  }
  return 'warn';
}

export default function ReservationsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<ReservationGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(
    () => (location.state as { message?: string } | null)?.message ?? null
  );
  const [selected, setSelected] = useState<Record<string, Set<string>>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const canPickup = user?.role === 'PHARMACY' || user?.role === 'ADMIN';
  const isClient = user?.role === 'CLIENT';

  // El mensaje de éxito llega desde el carrito; se limpia del historial para
  // que no reaparezca al recargar.
  useEffect(() => {
    if (!location.state) return;
    navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  const load = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }
    setError(null);
    try {
      setGroups(await listReservationGroups());
    } catch (cause) {
      setError(reservationErrorMessage(cause, 'No se pudieron cargar las reservas.'));
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Refresco silencioso mientras haya grupos activos: el job del backend
  // expira las reservas cada 60 s y así la vista refleja el cambio de estado.
  useEffect(() => {
    const hasPendingItems = groups.some(
      (group) =>
        isActiveGroup(group.status) &&
        group.items.some((item) => isActiveItem(item.status))
    );
    if (!hasPendingItems) {
      return;
    }
    const id = window.setInterval(() => void load(true), 60_000);
    return () => window.clearInterval(id);
  }, [groups, load]);

  const selectedIds = (groupId: string) => [...(selected[groupId] ?? EMPTY_SELECTION)];

  const clearSelection = (groupId: string) => {
    setSelected((prev) => ({ ...prev, [groupId]: new Set() }));
  };

  const toggleItem = (groupId: string, itemId: string) => {
    setSelected((prev) => {
      const next = new Set(prev[groupId] ?? []);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return { ...prev, [groupId]: next };
    });
  };

  const selectAllActive = (group: ReservationGroup) => {
    const active = group.items
      .filter((item) => isActiveItem(item.status))
      .map((item) => item.id);
    setSelected((prev) => ({ ...prev, [group.id]: new Set(active) }));
  };

  const runAction = async (
    group: ReservationGroup,
    action: () => Promise<unknown>,
    successMessage: string
  ) => {
    setError(null);
    setMessage(null);
    setBusyId(group.id);
    try {
      await action();
      setMessage(successMessage);
      clearSelection(group.id);
      await load(true);
    } catch (cause) {
      setError(reservationErrorMessage(cause));
    } finally {
      setBusyId(null);
    }
  };

  const pickupSelected = (group: ReservationGroup) => {
    const ids = selectedIds(group.id);
    if (ids.length === 0) {
      setError('Selecciona al menos un artículo para marcar como recogido.');
      return;
    }
    void runAction(
      group,
      () => pickupReservationGroup(group.id, { itemIds: ids }),
      'Recogida registrada. Las líneas no seleccionadas se han devuelto al stock.'
    );
  };

  const pickupAll = (group: ReservationGroup) => {
    void runAction(
      group,
      () => pickupReservationGroup(group.id, { all: true }),
      'Reserva marcada como recogida por completo.'
    );
  };

  const cancelSelected = (group: ReservationGroup) => {
    const ids = selectedIds(group.id);
    if (ids.length === 0) {
      setError('Selecciona al menos un artículo para cancelar.');
      return;
    }
    void runAction(
      group,
      () => cancelReservationGroup(group.id, { itemIds: ids }),
      'Líneas canceladas y stock restaurado.'
    );
  };

  const cancelAll = (group: ReservationGroup) => {
    if (
      !window.confirm(
        '¿Cancelar toda la reserva? El stock de todas las líneas volverá a la farmacia.'
      )
    ) {
      return;
    }
    void runAction(
      group,
      () => cancelReservationGroup(group.id, { all: true }),
      'Reserva cancelada y stock restaurado.'
    );
  };

  return (
    <section className="stack">
      <div className="hero">
        <div>
          <p className="eyebrow">Reservas</p>
          <h1>{isClient ? 'Mis reservas' : 'Reservas'}</h1>
          <p className="muted">
            {isClient
              ? 'Consulta el estado de tus conjuntos de recogida, su cuenta atrás y cancela lo que ya no necesites.'
              : canPickup
                ? 'Reservas de tu farmacia. Puedes marcar la recogida total o por líneas; lo no recogido vuelve al stock.'
                : 'Todas las reservas del sistema.'}
          </p>
        </div>
        <button type="button" className="btn ghost" onClick={() => void load()}>
          Actualizar
        </button>
      </div>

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

      {loading ? (
        <p className="muted">Cargando reservas…</p>
      ) : groups.length === 0 ? (
        <div className="card">
          <p className="muted center">No hay reservas todavía.</p>
          {isClient && (
            <p className="center">
              <Link to="/">Ir al comparador</Link>
            </p>
          )}
        </div>
      ) : (
        groups.map((group) => {
          const activeItems = group.items.filter((item) => isActiveItem(item.status));
          const hasActive = activeItems.length > 0;
          const remainingMs = new Date(group.expiresAt).getTime() - now;
          const expired = remainingMs <= 0;
          const actionable = hasActive && !expired;
          const selection = selected[group.id] ?? EMPTY_SELECTION;
          const showsExpiry = isActiveGroup(group.status) && hasActive;
          const displayStatus: ReservationGroupStatus =
            showsExpiry && expired ? 'EXPIRED' : group.status;
          const busy = busyId === group.id;

          return (
            <div key={group.id} className="card stack reservation-group">
              <div className="cart-group-head">
                <div>
                  <h2>{group.pharmacyName ?? group.pharmacyId.slice(0, 8)}</h2>
                  <p className="reservation-meta">
                    <span className={`badge ${badgeClass(displayStatus)}`}>
                      {GROUP_STATUS_LABEL[displayStatus]}
                    </span>
                    <span className="muted">
                      {group.itemCount} artículo{group.itemCount === 1 ? '' : 's'} · creada{' '}
                      {new Date(group.createdAt).toLocaleString()}
                    </span>
                    {showsExpiry &&
                      (expired ? (
                        <span className="countdown expired">Expirada</span>
                      ) : (
                        <span
                          className={`countdown${
                            remainingMs <= 5 * 60 * 1000 ? ' warn' : ''
                          }`}
                        >
                          Caduca en {formatRemaining(remainingMs)}
                        </span>
                      ))}
                  </p>
                  {canPickup && (
                    <p className="client-pickup-info">
                      <strong>{group.clientName ?? '—'}</strong>
                      {group.clientEmail ? ` · ${group.clientEmail}` : ''}
                      {group.clientPhone ? ` · ${group.clientPhone}` : ''}
                    </p>
                  )}
                </div>
                <div className="row-actions">
                  {actionable && (
                    <>
                      <button
                        type="button"
                        className="btn small ghost"
                        disabled={busy}
                        onClick={() => cancelAll(group)}
                      >
                        Cancelar todo
                      </button>
                      {canPickup && (
                        <>
                          <button
                            type="button"
                            className="btn small ghost"
                            onClick={() => selectAllActive(group)}
                          >
                            Seleccionar activos
                          </button>
                          <button
                            type="button"
                            className="btn small ghost"
                            disabled={busy || selection.size === 0}
                            onClick={() => pickupSelected(group)}
                          >
                            Retirar selección
                          </button>
                          <button
                            type="button"
                            className="btn small"
                            disabled={busy}
                            onClick={() => pickupAll(group)}
                          >
                            Retirar todo
                          </button>
                        </>
                      )}
                      {isClient && (
                        <button
                          type="button"
                          className="btn small ghost"
                          disabled={busy || selection.size === 0}
                          onClick={() => cancelSelected(group)}
                        >
                          Cancelar selección
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {actionable && <th aria-label="Seleccionar" />}
                      <th>Producto</th>
                      <th>Cant.</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.items.map((item) => {
                      const active = isActiveItem(item.status);
                      return (
                        <tr key={item.id}>
                          {actionable && (
                            <td>
                              {active && (
                                <input
                                  type="checkbox"
                                  checked={selection.has(item.id)}
                                  disabled={busy}
                                  onChange={() => toggleItem(group.id, item.id)}
                                  aria-label={`Seleccionar ${
                                    item.productName ?? item.productId
                                  }`}
                                />
                              )}
                            </td>
                          )}
                          <td>{item.productName ?? item.productId.slice(0, 8)}</td>
                          <td>{item.quantity}</td>
                          <td>
                            <span className={`badge ${badgeClass(item.status)}`}>
                              {ITEM_STATUS_LABEL[item.status]}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {canPickup && actionable && (
                <p className="muted reservation-hint">
                  Recogida parcial: las líneas no seleccionadas se marcan como no recogidas y su
                  stock vuelve a la farmacia.
                </p>
              )}
              {isClient && actionable && (
                <p className="muted reservation-hint">
                  Puedes cancelar líneas sueltas o la reserva completa; el stock se restaura en
                  ambos casos.
                </p>
              )}
            </div>
          );
        })
      )}
    </section>
  );
}
