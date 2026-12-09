import { handle } from 'hono/vercel';
import '../apps/api/dist/env.js';
import { createApp } from '../apps/api/dist/app.js';
import { createNeonDb } from '../apps/api/dist/db/client.js';
import {
  MemoryEnrollmentRepository,
  NeonEnrollmentRepository,
} from '../apps/api/dist/repository.js';

const databaseUrl = process.env.DATABASE_URL?.trim();
const repo = databaseUrl
  ? new NeonEnrollmentRepository(createNeonDb(databaseUrl))
  : new MemoryEnrollmentRepository();

const app = createApp(repo);

export default handle(app);
