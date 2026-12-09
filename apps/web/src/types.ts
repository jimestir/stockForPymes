export type UserRole = 'CLIENT' | 'PHARMACY' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  pharmacyId: string | null;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
  phone?: string;
  // El registro público solo crea clientes: las cuentas de farmacia las crea
  // un administrador (POST /api/pharmacies/:id/users).
  role: 'CLIENT';
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  ean: string | null;
  categoryId: string | null;
}

export interface InventoryItem {
  id: string;
  pharmacyId: string;
  productId: string;
  stock: number;
  price: number;
  version: number;
  updatedAt: string;
}

export interface PharmacyEvent {
  type: 'reservation.created' | 'reservation.updated' | 'inventory.updated';
  pharmacyId: string;
  timestamp: string;
  data: {
    groupId?: string;
    status?: string;
    productId?: string;
    stock?: number;
    price?: number;
  };
}

export type PharmacyStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Pharmacy {
  id: string;
  name: string;
  address: string;
  cp: string;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  status: PharmacyStatus;
  createdAt: string;
  updatedAt: string;
}
