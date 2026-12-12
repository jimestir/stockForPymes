import { useEffect, useState } from 'react';
import { getToken } from '../lib/auth-storage';
import { apiBaseUrl } from '../lib/api';
import type { PharmacyEvent } from '../types';

type ConnectionState = 'connecting' | 'open' | 'error' | 'closed';

function parseSseBlock(block: string): PharmacyEvent | null {
  const dataLine = block.split('\n').find((line) => line.startsWith('data:'));
  if (!dataLine) return null;
  try {
    return JSON.parse(dataLine.slice('data:'.length).trim()) as PharmacyEvent;
  } catch {
    return null;
  }
}

export default function LivePage() {
  const [events, setEvents] = useState<PharmacyEvent[]>([]);
  const [state, setState] = useState<ConnectionState>('connecting');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setState('error');
      setError('No hay una sesión válida para abrir el stream.');
      return;
    }

    const controller = new AbortController();
    let active = true;

    const connect = async () => {
      try {
        setState('connecting');
        const response = await fetch(`${apiBaseUrl}/api/events/pharmacy`, {
          headers: { Accept: 'text/event-stream', Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (!response.ok || !response.body) {
          throw new Error(`No se pudo conectar al stream (${response.status}).`);
        }

        setState('open');
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let pending = '';

        while (active) {
          const { done, value } = await reader.read();
          if (done) break;
          pending += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
          const blocks = pending.split('\n\n');
          pending = blocks.pop() ?? '';
          for (const block of blocks) {
            const event = parseSseBlock(block);
            if (event) {
              setEvents((current) => [event, ...current].slice(0, 40));
            }
          }
        }
        if (active) setState('closed');
      } catch (cause) {
        if (active && !controller.signal.aborted) {
          setState('error');
          setError(cause instanceof Error ? cause.message : 'Error conectando al stream.');
        }
      }
    };

    void connect();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return (
    <section className="stack">
      <div className="hero">
        <div>
          <p className="eyebrow">Panel de farmacia</p>
          <h1>Actividad en vivo</h1>
          <p className="muted">Estado del stream: <span className="badge">{state}</span></p>
        </div>
      </div>
      {error && <div className="alert error" role="alert">{error}</div>}
      <div className="card">
        {events.length === 0 ? (
          <p className="muted">Esperando cambios de reservas o inventario…</p>
        ) : (
          <ul className="event-list">
            {events.map((event, index) => (
              <li key={`${event.timestamp}-${index}`}>
                <span className="badge">{event.type}</span>
                <pre>{JSON.stringify(event, null, 2)}</pre>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
