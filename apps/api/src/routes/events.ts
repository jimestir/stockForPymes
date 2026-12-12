import { Router } from 'express';
import type { EventHub } from '../events/hub.js';
import { initSse, startHeartbeat, writeEvent } from '../events/sse.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function createEventsRouter(hub: EventHub) {
  const router = Router();

  router.get(
    '/pharmacy',
    requireAuth,
    requireRole('PHARMACY', 'ADMIN'),
    (req, res) => {
      const user = req.user!;

      let pharmacyId: string;
      if (user.role === 'PHARMACY') {
        if (!user.pharmacyId) {
          res
            .status(403)
            .json({ error: 'Pharmacy account is not linked to a pharmacy' });
          return;
        }
        pharmacyId = user.pharmacyId;
      } else {
        const query = req.query.pharmacyId;
        if (typeof query !== 'string' || !query.trim()) {
          res
            .status(400)
            .json({ error: 'pharmacyId query parameter is required for admin' });
          return;
        }
        if (!UUID_RE.test(query.trim())) {
          res.status(400).json({ error: 'pharmacyId must be a valid UUID' });
          return;
        }
        pharmacyId = query.trim();
      }

      initSse(res);

      const unsubscribe = hub.subscribe(pharmacyId, (event) =>
        writeEvent(res, event)
      );
      const stopHeartbeat = startHeartbeat(res);

      req.on('close', () => {
        unsubscribe();
        stopHeartbeat();
      });
    }
  );

  return router;
}
