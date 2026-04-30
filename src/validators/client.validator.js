import { z } from 'zod';

const addressSchema = z.object({
  street: z.string().trim().optional(),
  number: z.string().trim().optional(),
  postal: z.string().trim().optional(),
  city: z.string().trim().optional(),
  province: z.string().trim().optional()
});

export const createClientSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Client name is required' }).trim().min(1),
    cif: z.string({ required_error: 'CIF is required' }).trim().min(1),
    email: z.string().email('Invalid email').optional(),
    phone: z.string().trim().optional(),
    address: addressSchema.optional()
  })
});

export const updateClientSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).optional(),
    cif: z.string().trim().min(1).optional(),
    email: z.string().email('Invalid email').optional(),
    phone: z.string().trim().optional(),
    address: addressSchema.optional()
  })
});
