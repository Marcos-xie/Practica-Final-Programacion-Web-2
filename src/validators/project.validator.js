import { z } from 'zod';

const addressSchema = z.object({
  street: z.string().trim().optional(),
  number: z.string().trim().optional(),
  postal: z.string().trim().optional(),
  city: z.string().trim().optional(),
  province: z.string().trim().optional()
});

export const createProjectSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Project name is required' }).trim().min(1),
    projectCode: z.string({ required_error: 'Project code is required' }).trim().min(1),
    client: z.string({ required_error: 'Client ID is required' }),
    address: addressSchema.optional(),
    email: z.string().email('Invalid email').optional(),
    notes: z.string().trim().optional()
  })
});

export const updateProjectSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).optional(),
    projectCode: z.string().trim().min(1).optional(),
    client: z.string().optional(),
    address: addressSchema.optional(),
    email: z.string().email('Invalid email').optional(),
    notes: z.string().trim().optional(),
    active: z.boolean().optional()
  })
});
