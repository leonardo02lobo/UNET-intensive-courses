import { UsuarioAutorizado } from '@unet/shared';
import { Context, Hono, Next } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import { signAuthToken, verifyAuthToken } from './auth.js';
import { ConflictError, DomainValidationError, EnrollmentRepository } from './repository.js';

type AppEnv = {
  Variables: {
    usuario: UsuarioAutorizado;
  };
};

const CrearInscripcionSchema = z.object({
  estudiante: z.object({
    cedula: z
      .string()
      .trim()
      .regex(/^\d{6,9}$/, 'Ingresa una cédula válida (entre 6 y 9 dígitos numéricos).'),
    nombreCompleto: z
      .string()
      .trim()
      .min(3, 'Ingresa tu nombre y apellido completo.'),
    correo: z.string().trim().email('Ingresa un correo electrónico válido.'),
  }),
  materiaIds: z
    .array(z.string().min(1))
    .min(1, 'Debes seleccionar al menos una unidad curricular.'),
});

const LoginSchema = z.object({
  correo: z.string().trim().email('Ingresa un correo electrónico válido.'),
  password: z.string().min(1, 'Ingresa tu contraseña.'),
});

const CrearUsuarioSchema = z.object({
  nombre: z.string().trim().min(3, 'Ingresa el nombre completo del usuario.'),
  correo: z.string().trim().email('Ingresa un correo electrónico válido.'),
});

function createRateLimiter(options: { windowMs: number; max: number; message: string }) {
  const hits = new Map<string, number[]>();

  return async (c: Context<AppEnv>, next: Next) => {
    const ip =
      c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
      c.req.header('x-real-ip') ||
      'local';
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((ts) => now - ts < options.windowMs);

    if (recent.length >= options.max) {
      return c.json({ error: options.message }, 429);
    }

    recent.push(now);
    hits.set(ip, recent);
    await next();
  };
}

async function requireAuth(c: Context<AppEnv>, next: Next) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Sesión no autorizada. Inicia sesión para continuar.' }, 401);
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const usuario = await verifyAuthToken(token);
  if (!usuario) {
    return c.json({ error: 'Token inválido o expirado. Inicia sesión nuevamente.' }, 401);
  }
  c.set('usuario', usuario);
  await next();
}

async function requireAdmin(c: Context<AppEnv>, next: Next) {
  const usuario = c.get('usuario');
  if (!usuario || usuario.rol !== 'admin') {
    return c.json({ error: 'Acceso denegado: se requiere rol de administrador.' }, 403);
  }
  await next();
}

export function createApp(repo: EnrollmentRepository) {
  const app = new Hono<AppEnv>();

  app.use('*', secureHeaders());

  const allowedOrigins = (process.env.ALLOWED_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    '/api/*',
    cors({
      origin: (origin) => (origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0]),
      allowMethods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  const loginRateLimit = createRateLimiter({
    windowMs: 60_000,
    max: 10,
    message: 'Demasiados intentos de inicio de sesión. Espera un minuto.',
  });

  const inscripcionRateLimit = createRateLimiter({
    windowMs: 60_000,
    max: 15,
    message: 'Demasiadas solicitudes de inscripción. Espera un momento.',
  });

  app.get('/api/health', (c) => {
    return c.json({
      status: 'ok',
      databaseMode: repo.mode,
      timestamp: new Date().toISOString(),
    });
  });

  // --- Rutas públicas de catálogo e inscripción de estudiantes ---

  app.get('/api/unidades-curriculares', async (c) => {
    const q = c.req.query('q');
    const materias = await repo.listarUnidadesCurriculares(q);
    return c.json({ data: materias });
  });

  app.post('/api/inscripciones', inscripcionRateLimit, async (c) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'Cuerpo JSON inválido.' }, 400);
    }

    const parsed = CrearInscripcionSchema.safeParse(body);
    if (!parsed.success) {
      const primerError = parsed.error.issues[0]?.message ?? 'Datos de inscripción inválidos.';
      return c.json({ error: primerError, issues: parsed.error.issues }, 400);
    }

    try {
      const comprobante = await repo.crearInscripcion(
        parsed.data.estudiante,
        parsed.data.materiaIds,
      );
      return c.json({ data: comprobante }, 201);
    } catch (err) {
      if (err instanceof DomainValidationError) {
        return c.json({ error: err.message }, 422);
      }
      console.error('Error inesperado creando inscripción:', err);
      return c.json({ error: 'Error interno al procesar la inscripción.' }, 500);
    }
  });

  // --- Rutas protegidas de autenticación, consulta y administración ---

  app.post('/api/auth/login', loginRateLimit, async (c) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'Cuerpo JSON inválido.' }, 400);
    }

    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Credenciales inválidas.' }, 400);
    }

    const usuario = await repo.autenticarUsuario(parsed.data.correo, parsed.data.password);
    if (!usuario) {
      return c.json({ error: 'Correo o contraseña incorrectos.' }, 401);
    }

    const token = await signAuthToken(usuario);
    return c.json({ data: { token, usuario } });
  });

  app.get('/api/auth/me', requireAuth, (c) => {
    return c.json({ data: c.get('usuario') });
  });

  app.get('/api/inscripciones', requireAuth, async (c) => {
    const inscripciones = await repo.listarTodasInscripciones();
    return c.json({ data: inscripciones });
  });

  app.get('/api/inscripciones/:cedula', requireAuth, async (c) => {
    const cedula = c.req.param('cedula') ?? '';
    if (!/^\d{6,9}$/.test(cedula)) {
      return c.json({ error: 'Formato de cédula inválido.' }, 400);
    }
    const inscripciones = await repo.obtenerInscripcionesPorCedula(cedula);
    return c.json({ data: inscripciones });
  });

  app.get('/api/usuarios', requireAuth, requireAdmin, async (c) => {
    const usuarios = await repo.listarUsuarios();
    return c.json({ data: usuarios });
  });

  app.post('/api/usuarios', requireAuth, requireAdmin, async (c) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'Cuerpo JSON inválido.' }, 400);
    }

    const parsed = CrearUsuarioSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' }, 400);
    }

    try {
      const creado = await repo.crearUsuario(parsed.data.nombre, parsed.data.correo);
      return c.json({ data: creado }, 201);
    } catch (err) {
      if (err instanceof ConflictError) {
        return c.json({ error: err.message }, 409);
      }
      console.error('Error inesperado creando usuario:', err);
      return c.json({ error: 'Error interno al crear usuario.' }, 500);
    }
  });

  return app;
}
