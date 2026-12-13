import { z } from 'zod';

export function calcCbm(length, width, height) {
  const raw = Number((length * width * height).toFixed(6));
  const hundredths = Math.ceil(Number((raw * 100).toFixed(6)));
  const cbm = Number((hundredths / 100).toFixed(2));
  return cbm;
}

const twoDp = (v) => Math.round(v * 100) / 100 === v;

const positive = (label) =>
  z.coerce
    .number({ invalid_type_error: `Enter ${label}` })
    .positive(`${label} must be above 0`)
    .max(100000, `${label} is too large`)
    .refine(twoDp, 'Up to 2 decimals');

export function buildBookingSchema(c) {
  const hasDims = c.containerLength && c.containerWidth && c.containerHeight;

  return z
    .object({
      length: positive('length'),
      width: positive('width'),
      height: positive('height'),
      weightKg: positive('weight').refine(
        (v) => v <= c.availableWeightKg,
        `Only ${c.availableWeightKg} kg is left on this container`,
      ),
      category: z
        .string()
        .min(1, 'Select a category')
        .refine((v) => c.categoriesAllowed.includes(v), 'Not accepted by this container'),
      instructions: z.string().max(500, 'Up to 500 characters').optional(),
      consigneeName: z.string().trim().min(1, 'Required').max(255),
      consigneeCompany: z.string().trim().max(255).optional(),
      consigneeEmail: z.string().trim().min(1, 'Required').email('Enter a valid email'),
      consigneePhone: z
        .string()
        .trim()
        .regex(/^[+\d][\d\s-]{5,19}$/, 'Enter a valid phone')
        .optional()
        .or(z.literal('')),
    })
    .superRefine((v, ctx) => {
      // fit check: sort both sets of sides, compare one by one
      if (hasDims) {
        const cargo = [v.length, v.width, v.height].sort((a, b) => a - b);
        const box = [c.containerLength, c.containerWidth, c.containerHeight].sort((a, b) => a - b);
        if (cargo.some((side, i) => side > box[i])) {
          ctx.addIssue({
            code: 'custom',
            path: ['length'],
            message: 'Your cargo does not fit inside this container.',
          });
        }
      }

      const cbm = calcCbm(v.length, v.width, v.height);
      if (c.minCbmRequired && cbm < c.minCbmRequired) {
        ctx.addIssue({
          code: 'custom',
          path: ['length'],
          message: `This container needs at least ${c.minCbmRequired} CBM per booking.`,
        });
      }
      if (cbm > c.availableCbm) {
        ctx.addIssue({
          code: 'custom',
          path: ['length'],
          message: `Only ${c.availableCbm} CBM is left on this container.`,
        });
      }
    });
}
