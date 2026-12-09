import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { sign, verify } from 'hono/jwt';
import { UsuarioAutorizado } from '@unet/shared';
import { requireEnv } from './env.js';

const JWT_SECRET = requireEnv('JWT_SECRET');
if (JWT_SECRET.length < 32) {
  throw new Error(
    'Configuración insegura: JWT_SECRET en apps/api/.env debe tener al menos 32 caracteres.',
  );
}
const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$';

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}

export function generateRandomPassword(length = 10): string {
  const bytes = randomBytes(length);
  let body = '';
  for (let i = 0; i < length; i++) {
    body += PASSWORD_ALPHABET[bytes[i] % PASSWORD_ALPHABET.length];
  }
  return `UNET-${body}`;
}

export async function signAuthToken(usuario: UsuarioAutorizado): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 12; // 12 horas
  return sign(
    {
      sub: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      creadoEn: usuario.creadoEn,
      exp,
    },
    JWT_SECRET,
    'HS256',
  );
}

export async function verifyAuthToken(token: string): Promise<UsuarioAutorizado | null> {
  try {
    const payload = await verify(token, JWT_SECRET, 'HS256');
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.nombre !== 'string' ||
      typeof payload.correo !== 'string' ||
      (payload.rol !== 'admin' && payload.rol !== 'operador')
    ) {
      return null;
    }
    return {
      id: payload.sub,
      nombre: payload.nombre,
      correo: payload.correo,
      rol: payload.rol,
      creadoEn: typeof payload.creadoEn === 'string' ? payload.creadoEn : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
