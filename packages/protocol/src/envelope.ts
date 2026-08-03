import { z } from "zod";

export const EnvelopeSchema = z.object({
  v: z.literal(1),
  type: z.string().min(1),
  ts: z.number().int().nonnegative(),
  requestId: z.string().uuid().optional(),
  payload: z.unknown(),
});

export type Envelope = z.infer<typeof EnvelopeSchema>;

export const ErrorBodySchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
});

export type ErrorBody = z.infer<typeof ErrorBodySchema>;

export function makeEnvelope<T>(
  type: string,
  payload: T,
  requestId?: string,
): Envelope {
  return {
    v: 1,
    type,
    ts: Date.now(),
    requestId,
    payload,
  };
}
