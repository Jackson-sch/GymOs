import { z } from 'zod';

const serverSchema = z.object({
  DATABASE_URL: z.url({ message: 'DATABASE_URL debe ser una URL válida de PostgreSQL' }),
  DIRECT_URL: z.url({ message: 'DIRECT_URL debe ser una URL válida de PostgreSQL' }).optional(),
  SUPABASE_SECRET_KEY: z.string().min(1, 'SUPABASE_SECRET_KEY es requerido en servidor').optional(),
  CRON_SECRET: z.string().optional(),
  ALLOWED_DEV_ORIGIN: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().optional(),
});

const clientSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({ message: 'NEXT_PUBLIC_SUPABASE_URL debe ser una URL válida' }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1, 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY es requerido'),
  NEXT_PUBLIC_SITE_URL: z.url({ message: 'NEXT_PUBLIC_SITE_URL debe ser una URL válida' }).optional(),
  NEXT_PUBLIC_SENTRY_DSN: z.url({ message: 'NEXT_PUBLIC_SENTRY_DSN debe ser una URL válida' }).optional(),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().optional(),
});

const processEnv = {
  DATABASE_URL: process.env.DATABASE_URL,
  DIRECT_URL: process.env.DIRECT_URL,
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  CRON_SECRET: process.env.CRON_SECRET,
  ALLOWED_DEV_ORIGIN: process.env.ALLOWED_DEV_ORIGIN,
  VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
  VAPID_SUBJECT: process.env.VAPID_SUBJECT,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
};

const parsedServer = serverSchema.safeParse(processEnv);
const parsedClient = clientSchema.safeParse(processEnv);

if (!parsedServer.success || !parsedClient.success) {
  console.warn(
    '⚠️ Variables de entorno en validación:',
    parsedServer.success ? '' : JSON.stringify(parsedServer.error.format(), null, 2),
    parsedClient.success ? '' : JSON.stringify(parsedClient.error.format(), null, 2)
  );
}

export const env = {
  ...parsedServer.data,
  ...parsedClient.data,
};
