import { z } from 'zod';

const workerSchema = z.object({
  name: z.string().trim().min(1),
  hours: z.number().positive()
});

export const createDeliveryNoteSchema = z.object({
  body: z.object({
    project: z.string({ required_error: 'Project ID is required' }),
    client: z.string({ required_error: 'Client ID is required' }),
    format: z.enum(['material', 'hours'], { required_error: 'Format must be material or hours' }),
    description: z.string({ required_error: 'Description is required' }).trim().min(1),
    workDate: z.string({ required_error: 'Work date is required' }),
    material: z.string().trim().optional(),
    quantity: z.number().positive().optional(),
    unit: z.string().trim().optional(),
    hours: z.number().positive().optional(),
    workers: z.array(workerSchema).optional()
  }).refine((data) => {
    if (data.format === 'material' && !data.material) {
      return false;
    }
    return true;
  }, {
    message: 'Material field is required when format is material',
    path: ['material']
  }).refine((data) => {
    if (data.format === 'hours' && !data.hours && (!data.workers || data.workers.length === 0)) {
      return false;
    }
    return true;
  }, {
    message: 'Hours or workers are required when format is hours',
    path: ['hours']
  })
});
