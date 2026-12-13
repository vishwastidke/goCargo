import { z } from 'zod';

const optionalNumber = z
  .string()
  .trim()
  .refine((v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) > 0), 'Enter a number above 0');

export const searchSchema = z
  .object({
    origin: z.string().trim().min(1, 'Select origin terminal'),
    destination: z.string().trim().min(1, 'Select destination terminal'),
    readyBy: z.string().min(1, 'Select date and time'),
    category: z.string().min(1, 'Select at least one category'),
    length: z.coerce.number({ invalid_type_error: 'Enter length' }).positive('Must be above 0'),
    width: z.coerce.number({ invalid_type_error: 'Enter width' }).positive('Must be above 0'),
    height: z.coerce.number({ invalid_type_error: 'Enter height' }).positive('Must be above 0'),
    weight: z.coerce.number({ invalid_type_error: 'Enter weight' }).positive('Must be above 0'),
  })
  .superRefine((d, ctx) => {
    const filled = [d.length, d.width, d.height].filter((v) => v !== '').length;
    if (filled > 0 && filled < 3) {
      ['length', 'width', 'height'].forEach((f) => {
        if (d[f] === '')
          ctx.addIssue({ code: 'custom', path: [f], message: 'Needed with the other sizes' });
      });
    }

    if (d.origin && d.origin === d.destination) {
      ctx.addIssue({
        code: 'custom',
        path: ['destination'],
        message: 'Destination must be different from origin',
      });
    }
  });

export const cleanParams = (values) =>
  Object.fromEntries(Object.entries(values).filter(([, v]) => v !== '' && v != null));
