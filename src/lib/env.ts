import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().url(),
  DATABASE_URL_UNPOOLED: z.string().optional(),
  AUTH_SECRET: z
    .string()
    .min(32, "AUTH_SECRET must be at least 32 characters")
    .refine(
      (v) => process.env.NODE_ENV !== "production" || !v.startsWith("replace-me"),
      "Set AUTH_SECRET to a random value in production (openssl rand -base64 32)",
    ),
  APP_URL: z.string().url().default("http://localhost:3000"),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("Live Chat <onboarding@resend.dev>"),
});

type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | undefined;

/** Parsed on first use rather than at import time so builds work without secrets. */
export function serverEnv(): ServerEnv {
  if (!cached) {
    const emptyToUndefined = Object.fromEntries(
      Object.entries(process.env).map(([k, v]) => [k, v === "" ? undefined : v]),
    );
    cached = schema.parse(emptyToUndefined);
  }
  return cached;
}
