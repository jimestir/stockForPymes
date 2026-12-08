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
