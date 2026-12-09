## Context

El monorepo (`packages/shared`, `apps/api`, `apps/web`) ya soporta el catálogo de unidades curriculares e inscripciones de estudiantes con persistencia en **Neon PostgreSQL** (vía Drizzle ORM) o repositorio en memoria para pruebas locales. Se requiere añadir autenticación cerrada para personal administrativo y un dashboard de seguimiento de matriculados sin interrumpir el portal público de inscripción.

## Goals / Non-Goals

**Goals:**
- Permitir inicio de sesión desde un panel en la barra superior (header UNET) sin registro público.
- Provisionar el usuario inicial `leonardo.lobo@unet.edu.ve` en seed y en modo memoria.
- Permitir a usuarios autenticados crear nuevos usuarios autorizados (nombre + correo) generando automáticamente una contraseña segura que se muestra una sola vez con botón de copiado (Opción A).
- Mostrar un Dashboard principal con la lista de personas matriculadas, sus materias, UC acumuladas y filtros por materia/búsqueda.

**Non-Goals:**
- Envío automático de contraseñas por correo electrónico (SMTP/Resend).
- Registro abierto ("Sign Up") para estudiantes o terceros.
- Recuperación automática de contraseña por email en esta fase.

## Decisions

1. **Hashing nativo con `node:crypto` (`scryptSync` + `randomBytes`):**
   - *Por qué:* Cero dependencias nativas externas (`bcrypt`/`argon2` requieren compilación nativa y suelen dar problemas en entornos serverless). `crypto.scryptSync` con salt aleatorio por usuario es estándar en Node.js y seguro.
2. **Tokens de sesión firmados con HMAC-SHA256 (`hono/jwt` o JWT compacto propio) vía Bearer Token:**
   - *Por qué:* Hono incluye soporte nativo para JWT (`hono/jwt`), sin estado en servidor y compatible tanto con proxy Vite local como con despliegues serverless.
3. **Entrega única de contraseña generada (Opción A):**
   - *Por qué:* Al crear un usuario, el backend genera una contraseña aleatoria legible (ej. 12 caracteres alfanuméricos), almacena solo el hash en `usuarios.password_hash` y retorna la clave en texto plano únicamente en la respuesta `201` para que el administrador la copie y la comparta.
4. **Esquema en Drizzle (`usuarios`):**
   - Tabla `usuarios` (`id`, `nombre`, `correo` unique, `password_hash`, `rol`, `creado_en`), manteniendo compatibilidad dual con `MemoryEnrollmentRepository` y `NeonEnrollmentRepository`.

## Risks / Trade-offs

- **[Pérdida de la contraseña generada antes de copiarla]** → Mitigación: Mostrar un modal/tarjeta destacada tras crear el usuario con botón "Copiar credenciales" y advertencia clara de que no volverá a mostrarse.
- **[Secreto JWT por defecto en desarrollo]** → Mitigación: Leer `JWT_SECRET` desde `.env` con un fallback explícito solo para desarrollo local y documentarlo en `.env.example`.
