import { z } from 'zod';

export const registerSchema = z
  .object({
    email: z.email(),
    password: z.string().min(8),
    name: z.string().min(1).max(120),
    phone: z.string().min(6).max(30).optional(),
    // PHARMACY is accepted by the schema only to answer with a clear 403:
    // pharmacy accounts are created by an administrator
    // (POST /api/pharmacies/:id/users), never through public registration.
    role: z.enum(['CLIENT', 'PHARMACY']).default('CLIENT'),
    pharmacyId: z.uuid().optional()
  })
  .superRefine((data, ctx) => {
    if (data.role === 'CLIENT' && data.pharmacyId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'pharmacyId is not allowed when role is CLIENT',
        path: ['pharmacyId']
      });
    }
  });

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1)
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
