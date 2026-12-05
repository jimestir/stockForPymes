import type { Response } from 'express';
import { env } from '../config/env.js';
import type { PharmacyEvent } from './types.js';

/**
 * Prepara la respuesta como stream `text/event-stream` y envía las cabeceras.
 * Debe llamarse antes de escribir cualquier evento.
 */
export function initSse(res: Response): void {
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  // Evita que proxies (p. ej. nginx) almacenen en búfer la respuesta.
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
}

/**
 * Escribe un evento en el formato SSE:
 *   event: <type>
 *   data: <json>
 */
export function writeEvent(res: Response, event: PharmacyEvent): void {
  if (res.destroyed || res.writableEnded) {
    return;
  }
  try {
    res.write(`event: ${event.type}\n`);
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  } catch {
    // Conexión cerrada; la limpieza la gestiona el handler 'close'.
  }
}

/**
 * Envía un comentario `: ping` cada `SSE_HEARTBEAT_MS` para mantener viva la
 * conexión a través de proxies. Devuelve la función que detiene el intervalo.
 */
export function startHeartbeat(res: Response): () => void {
  const handle = setInterval(() => {
    if (res.destroyed || res.writableEnded) {
      return;
    }
    try {
      res.write(': ping\n\n');
    } catch {
      // Conexión caída; el handler 'close' se encarga de detener el intervalo.
    }
  }, env.SSE_HEARTBEAT_MS);

  if (typeof handle.unref === 'function') {
    handle.unref();
  }

  return () => clearInterval(handle);
}
