## Why

El sistema ya permite a los estudiantes visualizar materias e inscribirse, pero el personal administrativo y coordinadores necesitan iniciar sesión de forma segura para consultar quiénes se han matriculado y gestionar quién tiene acceso al panel. Al ser un entorno universitario interno, no debe existir registro público abierto: el acceso parte de un usuario administrador inicial (`leonardo.lobo@unet.edu.ve`) que habilita a nuevos usuarios con credenciales generadas automáticamente.

## What Changes

- Agregar un panel/acceso de **Inicio de Sesión** en la barra superior (header UNET) sin bloquear el flujo público de inscripción de estudiantes.
- Crear un usuario administrador inicial (`leonardo.lobo@unet.edu.ve`) mediante seed tanto en Neon PostgreSQL como en el repositorio en memoria.
- Implementar un panel interno de **Gestión de Usuarios** para crear nuevos usuarios autorizados (nombre + correo) con **contraseña generada automáticamente**, mostrada una sola vez con opción de copiar credenciales (Opción A) y almacenada de forma segura (hash).
- Implementar el **Dashboard Principal de Matriculados** visible al iniciar sesión, mostrando las personas inscritas, sus materias, total de UC y filtros de consulta.

## Capabilities

### New Capabilities
- `admin-auth`: Inicio de sesión cerrado (sin registro público), usuario administrador inicial `leonardo.lobo@unet.edu.ve`, gestión de sesiones y creación de usuarios autorizados con contraseña generada automáticamente mostrada una sola vez.
- `enrollment-dashboard`: Dashboard administrativo autenticado para visualizar, buscar y filtrar las personas matriculadas en los cursos intensivos, sus unidades curriculares y carga académica.

### Modified Capabilities
<!-- No cambian los requisitos funcionales de subject-enrollment para el estudiante -->

## Impact

- **`packages/shared`**: Nuevos tipos compartidos (`UsuarioAutorizado`, `UsuarioCreacionResultado`, `SesionAuth`, `ResumenMatriculado`).
- **`apps/api`**: Nueva tabla `usuarios` en Drizzle (`schema.ts`) + seed de `leonardo.lobo@unet.edu.ve`, rutas `/api/auth/login`, `/api/auth/me`, `/api/usuarios` y `/api/inscripciones` (listado general protegido).
- **`apps/web`**: Botón/modal de login en el header UNET, vista autenticada con el Dashboard de Matriculados y panel para agregar usuarios con copia de contraseña generada.
