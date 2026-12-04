import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  // API_PORT для локальної розробки, PORT задає хостинг
  PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string().url(),
  CLIENT_ORIGIN: z.string().default('http://localhost:5180'),
  RESULTS_KEY: z.string().min(4).default('trustmaster-results'),
});

export const env = schema.parse({ ...process.env, PORT: process.env.API_PORT ?? process.env.PORT });
