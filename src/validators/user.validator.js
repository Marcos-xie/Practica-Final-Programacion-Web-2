import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .email('Invalid email address')
      .transform((e) => e.toLowerCase().trim()),
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters long')
  })
});

export const loginSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .email('Invalid email address')
      .transform((e) => e.toLowerCase().trim()),
    password: z.string({ required_error: 'Password is required' })
  })
});

export const validateEmailSchema = z.object({
  body: z.object({
    code: z
      .string({ required_error: 'Verification code is required' })
      .length(6, 'Verification code must be exactly 6 characters')
  })
});

export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string({ required_error: 'Refresh token is required' })
  })
});

export const personalDataSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Name is required' }).trim(),
    lastName: z.string({ required_error: 'Last name is required' }).trim(),
    nif: z.string({ required_error: 'NIF is required' }).trim()
  })
});

const addressSchema = z.object({
  street: z.string().trim(),
  number: z.string().trim(),
  postal: z.string().trim(),
  city: z.string().trim(),
  province: z.string().trim()
});

export const companyDataSchema = z.object({
  body: z
    .object({
      name: z.string().trim().optional(),
      cif: z.string().trim().optional(),
      isFreelance: z.boolean().default(false),
      address: addressSchema.optional()
    })
    .refine(
      (data) => {
        if (!data.isFreelance && (!data.cif || !data.name)) {
          return false;
        }
        return true;
      },
      {
        message: 'Name and CIF are required if isFreelance is false',
        path: ['cif']
      }
    )
});

export const inviteSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .email('Invalid email address')
      .transform((e) => e.toLowerCase().trim())
  })
});
