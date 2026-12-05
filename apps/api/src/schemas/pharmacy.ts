import { z } from 'zod';

export const pharmacyStatusSchema = z.enum(['PENDING', 'APPROVED', 'REJECTED']);

export const pharmacyCreateSchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  cp: z.string().min(1),
  lat: z.number().optional(),
  lng: z.number().optional(),
  phone: z.string().optional(),
  status: pharmacyStatusSchema.optional()
});

export const pharmacyUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  address: z.string().min(1).optional(),
  cp: z.string().min(1).optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  phone: z.string().optional(),
  status: pharmacyStatusSchema.optional()
});

export type PharmacyCreateInput = z.infer<typeof pharmacyCreateSchema>;
export type PharmacyUpdateInput = z.infer<typeof pharmacyUpdateSchema>;
