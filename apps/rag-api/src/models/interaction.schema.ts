import { z } from 'zod';

export const checkInteractionSchema = z.object({
  drugs: z
    .array(z.string().min(1).max(200))
    .min(2, 'At least 2 drugs are required')
    .max(10, 'Maximum 10 drugs per request'),
});

export type CheckInteractionInput = z.infer<typeof checkInteractionSchema>;
