import { z } from "zod";

const SAFE_TOKEN_RE = /^[A-Za-z0-9_./:-]{1,64}$/;
const SafeTokenSchema = z.string().regex(SAFE_TOKEN_RE);

export const LogEntrySchema = z
  .object({
    route: SafeTokenSchema.optional(),
    code: SafeTokenSchema.optional(),
    ms: z.number().finite().nonnegative().optional(),
    model: SafeTokenSchema.optional(),
    tokensIn: z.number().int().nonnegative().optional(),
    tokensOut: z.number().int().nonnegative().optional(),
    rule: SafeTokenSchema.optional(),
  })
  .strict();

export interface LogEntry {
  route?: string;
  code?: string;
  ms?: number;
  model?: string;
  tokensIn?: number;
  tokensOut?: number;
  rule?: string;
}

/**
 * Write a single-line JSON log entry with strictly allowlisted keys and safe token values.
 * Never throws and never echoes the bad entry: a logging bug must not turn a successful request into a 500.
 */
export function log(entry: LogEntry): void {
  const result = LogEntrySchema.safeParse(entry);
  if (!result.success) {
    process.stdout.write('{"code":"LOG_INVALID"}\n');
    return;
  }
  process.stdout.write(JSON.stringify(result.data) + "\n");
}
