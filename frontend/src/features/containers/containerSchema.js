import { z } from 'zod';
import { calcCbm } from './containerFormConfig';

export const buildContainerSchema = (isEdit) =>
  z
    .object({
      originTerminal: z.string().min(1, 'Select origin terminal'),
      destinationTerminal: z.string().min(1, 'Select destination terminal'),
      containerType: z.string().min(1, 'Select container type'),
      containerLength: z.coerce
        .number({ invalid_type_error: 'Enter length' })
        .positive('Must be above 0'),
      containerWidth: z.coerce
        .number({ invalid_type_error: 'Enter width' })
        .positive('Must be above 0'),
      containerHeight: z.coerce
        .number({ invalid_type_error: 'Enter height' })
        .positive('Must be above 0'),
      totalWeightKg: z.coerce
        .number({ invalid_type_error: 'Enter weight' })
        .positive('Must be above 0'),
      departureAt: z.coerce.date().min(1, 'Select departure date and time'),
      cutoffAt: z.coerce.date().min(1, 'Select cut-off date and time'),
      estimatedArrivalAt: z.coerce.date().min(1, 'Enter estimated arrival date and time'),
      availableCbm: z.coerce
        .number({ invalid_type_error: 'Enter available CBM' })
        .positive('Must be above 0'),
      availableWeightKg: z.coerce
        .number({ invalid_type_error: 'Enter available weight' })
        .positive('Must be above 0'),
      minCbmRequired: z.coerce
        .number({ invalid_type_error: 'Enter minimum CBM' })
        .positive('Must be above 0'),
      pricePerCbm: z.coerce
        .number({ invalid_type_error: 'Enter price' })
        .positive('Must be above 0'),
      categoriesAllowed: z.array(z.string()).min(1, 'Select at least one category'),
      isActive: z.boolean(),
    })
    .superRefine((v, ctx) => {
      if (v.originTerminal && v.originTerminal === v.destinationTerminal) {
        ctx.addIssue({
          code: 'custom',
          path: ['destinationTerminal'],
          message: 'Destination must be different from origin',
        });
      }

      if (v.departureAt && v.cutoffAt) {
        const departure = new Date(v.departureAt);
        const cutoff = new Date(v.cutoffAt);
        if (cutoff >= departure) {
          ctx.addIssue({
            code: 'custom',
            path: ['cutoffAt'],
            message: 'Cut-off must be before departure',
          });
        }
        if (!isEdit && cutoff <= new Date()) {
          ctx.addIssue({
            code: 'custom',
            path: ['cutoffAt'],
            message: 'Cut-off must be in the future',
          });
        }
        if (!isEdit && departure <= new Date()) {
          ctx.addIssue({
            code: 'custom',
            path: ['departureAt'],
            message: 'Departure must be in the future',
          });
        }
      }

      const totalCbm = calcCbm(v.containerLength, v.containerWidth, v.containerHeight);

      if (totalCbm && Number(v.availableCbm) > totalCbm) {
        ctx.addIssue({
          code: 'custom',
          path: ['availableCbm'],
          message: `Cannot be more than total CBM (${totalCbm})`,
        });
      }

      if (Number(v.totalWeightKg) && Number(v.availableWeightKg) > Number(v.totalWeightKg)) {
        ctx.addIssue({
          code: 'custom',
          path: ['availableWeightKg'],
          message: 'Cannot be more than total weight',
        });
      }

      if (Number(v.availableCbm) && Number(v.minCbmRequired) > Number(v.availableCbm)) {
        ctx.addIssue({
          code: 'custom',
          path: ['minCbmRequired'],
          message: 'Cannot be more than available CBM',
        });
      }
    });
