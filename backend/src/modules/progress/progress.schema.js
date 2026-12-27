import { z } from 'zod';

export const updateProgressSchema = z
  .object({
    status: z.enum(['UNSOLVED', 'SOLVED', 'REVISIT']).optional(),
    notes: z.string().max(10000, 'Notes cannot exceed 10,000 characters').optional(),
  })
  .refine((data) => data.status !== undefined || data.notes !== undefined, {
    message: 'At least one of status or notes must be provided.',
  });
