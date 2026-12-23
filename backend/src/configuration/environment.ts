import { z } from 'zod';

const optionalNonEmptyText = z
  .string()
  .optional()
  .transform((value) => (value === undefined || value.trim() === '' ? undefined : value.trim()));

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  // Address of the frontend. Used for CORS and for links in emails.
  APP_URL: z.url(),
  // Pooled Neon connection string (host ends in -pooler).
  DATABASE_URL: z.string().min(1),
  // Long random text that signs login sessions.
  AUTH_SECRET: z.string().min(32, 'must be at least 32 characters'),
  // Domain of the login cookie with a leading dot, for example .example.com. Empty on localhost.
  SESSION_COOKIE_DOMAIN: optionalNonEmptyText,
  R2_ACCOUNT_ID: z.string().min(1),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  R2_BUCKET_PUBLIC: z.string().min(1),
  R2_BUCKET_ORIGINALS: z.string().min(1),
  // Public address of the media bucket (custom domain such as https://media.example.com).
  R2_PUBLIC_URL: z.url(),
  // Shared with the frontend. When set, a change in the dashboard refreshes the public pages at
  // once. Leave it empty and the pages refresh by themselves after a couple of minutes.
  REVALIDATE_SECRET: z
    .string()
    .min(32, 'must be at least 32 characters')
    .optional()
    .or(z.literal('').transform(() => undefined)),
});

export type ApplicationEnvironment = z.infer<typeof environmentSchema>;

/**
 * Reads and checks the environment variables.
 * The error message lists only variable names and the problem, never the values.
 */
export function parseEnvironment(rawEnvironment: NodeJS.ProcessEnv): ApplicationEnvironment {
  const parsedEnvironment = environmentSchema.safeParse(rawEnvironment);

  if (!parsedEnvironment.success) {
    const problemDescriptions = parsedEnvironment.error.issues.map(
      (issue) => `${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Invalid environment variables. ${problemDescriptions.join('; ')}`);
  }

  return parsedEnvironment.data;
}
