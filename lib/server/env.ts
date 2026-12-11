import "server-only";
import { z } from "zod";

const schema = z
  .object({
    SESSION_SECRET: z.string().min(32, "needs at least 32 characters"),
    FIREBASE_PROJECT_ID: z.string().min(1, "is required"),
    FIRESTORE_EMULATOR_HOST: z.string().optional(),
    FIREBASE_CLIENT_EMAIL: z.string().optional(),
    FIREBASE_PRIVATE_KEY: z.string().optional(),
    APP_DEBUG: z.string().optional(),
    APP_URL: z.url("must be a full address such as https://example.com").optional(),
    MAIL_HOST: z.string().optional(),
    MAIL_PORT: z.string().optional(),
    MAIL_ENCRYPTION: z.string().optional(),
    MAIL_USERNAME: z.string().optional(),
    MAIL_PASSWORD: z.string().optional(),
    MAIL_FROM_ADDRESS: z.string().optional(),
    MAIL_FROM_NAME: z.string().optional(),
    MAIL_TIMEOUT: z.string().optional(),
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
    VERCEL_ENV: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.MAIL_HOST && !env.APP_URL && env.VERCEL_ENV === "production") {
      ctx.addIssue({ code: "custom", path: ["APP_URL"], message: "is required to put links in emails" });
    }
    if (env.FIRESTORE_EMULATOR_HOST) {
      if (env.VERCEL_ENV === "production") {
        ctx.addIssue({ code: "custom", path: ["FIRESTORE_EMULATOR_HOST"], message: "must not be set in production" });
      }
      return;
    }
    for (const key of ["FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY"] as const) {
      if (!env[key]) {
        ctx.addIssue({ code: "custom", path: [key], message: "is required without the emulator" });
      }
    }
  });

export type Env = z.infer<typeof schema>;

/** Checks the settings the server needs. Names what is wrong, never prints a value. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  // An empty line in an env file means "not set".
  const set = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ""));
  const result = schema.safeParse(set);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => {
      const name = issue.path.join(".");
      return set[name] === undefined && issue.code === "invalid_type" ? `${name} is missing` : `${name} ${issue.message}`;
    });
    throw new Error(`Environment is not set up: ${problems.join("; ")}.`);
  }
  return result.data;
}

let cached: Env | undefined;

/** Read on first use, not at import, so a build does not need the secrets. */
export function env(): Env {
  return (cached ??= parseEnv(process.env));
}
