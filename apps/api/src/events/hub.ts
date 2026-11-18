import type { PharmacyEvent } from './types.js';

type Listener = (event: PharmacyEvent) => void;

/**
 * Bus de eventos en memoria (pub/sub) por farmacia.
 *
 * Suficiente para un único proceso Node: cada conexión SSE se suscribe al
 * `pharmacyId` que le interesa y recibe los eventos que se publican para esa
 * farmacia. Si en el futuro se escala a varios procesos habría que sustituirlo
 * por un broker externo (Redis, etc.).
 */
export class EventHub {
  private readonly subscribers = new Map<string, Set<Listener>>();

  /** Suscribe un listener a los eventos de una farmacia y devuelve la función de cancelación. */
  subscribe(pharmacyId: string, listener: Listener): () => void {
    const set = this.subscribers.get(pharmacyId) ?? new Set<Listener>();
    set.add(listener);
    this.subscribers.set(pharmacyId, set);

    return () => {
      set.delete(listener);
      if (set.size === 0) {
        this.subscribers.delete(pharmacyId);
      }
    };
  }

  /** Publica un evento a todos los suscriptores de su farmacia. */
  publish(event: PharmacyEvent): void {
    const set = this.subscribers.get(event.pharmacyId);
    if (!set) {
      return;
    }

    // Iteramos sobre una copia para que un listener que se desuscriba durante
    // la entrega no se salte a los demás.
    for (const listener of [...set]) {
      try {
        listener(event);
      } catch {
        // Un listener roto (p. ej. socket caído) no debe tumbar el resto.
      }
    }
  }

  /** Número de suscriptores de una farmacia o, si se omite, total. */
  subscriberCount(pharmacyId?: string): number {
    if (pharmacyId) {
      return this.subscribers.get(pharmacyId)?.size ?? 0;
    }
    let total = 0;
    for (const set of this.subscribers.values()) {
      total += set.size;
    }
    return total;
  }
}

/** Instancia compartida por toda la aplicación (igual que el cliente Prisma). */
export const eventHub = new EventHub();
