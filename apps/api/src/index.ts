import './env.js';
import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { createNeonDb } from './db/client.js';
import { MemoryEnrollmentRepository, NeonEnrollmentRepository } from './repository.js';

const port = Number(process.env.PORT ?? 3001);
const databaseUrl = process.env.DATABASE_URL?.trim();

const repo = databaseUrl
  ? new NeonEnrollmentRepository(createNeonDb(databaseUrl))
  : new MemoryEnrollmentRepository();

const app = createApp(repo);

serve({
  fetch: app.fetch,
  port,
});
