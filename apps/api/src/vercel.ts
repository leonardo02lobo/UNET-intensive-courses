import { getRequestListener } from '@hono/node-server';
import './env.js';
import { createApp } from './app.js';
import { createNeonDb } from './db/client.js';
import { MemoryEnrollmentRepository, NeonEnrollmentRepository } from './repository.js';

const databaseUrl = process.env.DATABASE_URL?.trim();
const repo = databaseUrl
  ? new NeonEnrollmentRepository(createNeonDb(databaseUrl))
  : new MemoryEnrollmentRepository();

const app = createApp(repo);

export default getRequestListener(app.fetch);
