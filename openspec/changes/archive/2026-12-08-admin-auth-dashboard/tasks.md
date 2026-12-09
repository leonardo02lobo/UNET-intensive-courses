## 1. Tipos Compartidos y Esquema de Base de Datos

- [x] 1.1 Agregar tipos de usuario, autenticación y resumen de matriculados en `packages/shared/src/index.ts`
- [x] 1.2 Agregar tabla `usuarios` en `apps/api/src/db/schema.ts` y seed del usuario inicial `leonardo.lobo@unet.edu.ve` en `apps/api/src/db/seed.ts`

## 2. API de Autenticación, Usuarios y Matriculados

- [x] 2.1 Implementar utilidades de hash (`scryptSync`), generación aleatoria de contraseñas y JWT en `apps/api/src/auth.ts`
- [x] 2.2 Extender `EnrollmentRepository` (en memoria y Neon) con gestión de usuarios y listado general de inscripciones
- [x] 2.3 Agregar endpoints `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/usuarios`, `POST /api/usuarios` y `GET /api/inscripciones` en `apps/api/src/app.ts`

## 3. Interfaz Web (Login Superior, Gestión de Usuarios y Dashboard)

- [x] 3.1 Agregar barra/panel de Login en el header UNET de `apps/web/src/App.tsx` manteniendo el portal público de inscripción
- [x] 3.2 Construir el Dashboard principal de personas matriculadas con KPIs, buscador y filtro por materia
- [x] 3.3 Construir el panel "Agregar Usuario" (nombre y correo) mostrando la contraseña generada una sola vez con botón de copiado

## 4. Verificación

- [x] 4.1 Compilar monorepo (`npm run build`) y probar flujo completo de login, creación de usuario y dashboard en `apps/api`
