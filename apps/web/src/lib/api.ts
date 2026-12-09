import { getToken } from './auth-storage';

export const apiBaseUrl: string = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface ErrorBody {
  error?: string;
  details?: Array<{ message?: string; path?: Array<string | number> }>;
}

/**
 * Único cliente HTTP de la app: añade la URL base, el token Bearer y
 * normaliza los errores del backend ({ error, details? }) en ApiError.
 */
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers });

  if (!response.ok) {
    let message = `Error ${response.status}`;
    try {
      const body = (await response.json()) as ErrorBody;
      if (body.error) {
        message = body.error;
        const first = body.details?.find((detail) => detail.message);
        if (first?.message) {
          const where = first.path && first.path.length > 0 ? ` (${first.path.join('.')})` : '';
          message = `${message}: ${first.message}${where}`;
        }
      }
    } catch {
      // Respuesta sin JSON: se conserva el mensaje por defecto.
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
