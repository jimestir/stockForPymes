/**
 * Tipos de evento que se emiten por SSE a los paneles de farmacia.
 *
 * `reservation.created` y `reservation.updated` se publican cuando cambia una
 * reserva (creación, recogida, cancelación o expiración). `inventory.updated`
 * se publica cuando una farmacia cambia el stock o el precio de un producto.
 */
export type PharmacyEventType =
  | 'reservation.created'
  | 'reservation.updated'
  | 'inventory.updated';

export interface ReservationEventData {
  groupId: string;
  status: string;
}

export interface InventoryEventData {
  productId: string;
  stock: number;
  price: number;
}

export interface PharmacyEvent {
  type: PharmacyEventType;
  pharmacyId: string;
  timestamp: string;
  data: ReservationEventData | InventoryEventData;
}
