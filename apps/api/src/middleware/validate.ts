import type { RequestHandler } from 'express';
import { z, type ZodSchema } from 'zod';

export function validateBody(schema: ZodSchema): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res
        .status(400)
        .json({ error: 'Invalid body', details: result.error.issues });
      return;
    }
    req.body = result.data;
    next();
  };
}

const uuidSchema = z.uuid();

/** Rejects malformed route ids with 400 before they reach Prisma (which would fail with 500). */
export function validateUuidParam(name: string): RequestHandler {
  return (req, res, next) => {
    if (!uuidSchema.safeParse(req.params[name]).success) {
      res.status(400).json({ error: `${name} must be a valid UUID` });
      return;
    }
    next();
  };
}
