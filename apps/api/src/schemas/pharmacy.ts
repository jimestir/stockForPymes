import { z } from 'zod';

export const pharmacyStatusSchema = z.enum(['PENDING', 'APPROVED', 'REJECTED']);

export const pharmacyCreateSchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  cp: z.string().min(1),
  lat: z.number().optional(),
  lng: z.number().optional(),
  phone: z.string().optional(),
  description: z.string().max(500).optional(),
  imageUrl: z.url().optional(),
  status: pharmacyStatusSchema.optional()
});

export const pharmacyUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  address: z.string().min(1).optional(),
  cp: z.string().min(1).optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  phone: z.string().optional(),
  description: z.string().max(500).optional(),
  imageUrl: z.url().optional(),
  status: pharmacyStatusSchema.optional()
});

export const pharmacyUserCreateSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
  name: z.string().min(1).max(120),
  phone: z.string().min(6).max(30).optional()
});

export type PharmacyCreateInput = z.infer<typeof pharmacyCreateSchema>;
export type PharmacyUpdateInput = z.infer<typeof pharmacyUpdateSchema>;
export type PharmacyUserCreateInput = z.infer<typeof pharmacyUserCreateSchema>;
