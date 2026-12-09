import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = dirname(fileURLToPath(import.meta.url));
const apiEnvPath = resolve(__dirname, '../.env');
const rootEnvPath = resolve(__dirname, '../../../.env');

if (existsSync(apiEnvPath)) {
  dotenv.config({ path: apiEnvPath });
} else if (existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else {
  dotenv.config();
}

export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Variable de entorno requerida no definida: ${name}. Configúrala en apps/api/.env`);
  }
  return value;
}
