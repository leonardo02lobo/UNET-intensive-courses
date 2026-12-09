# Propuesta: Sistema de Visualización e Inscripción de Cursos Intensivos (UNET)

## 1. Contexto y Problema
Actualmente, la gestión y preinscripción de unidades curriculares para cursos intensivos en la UNET se realiza mediante hojas de cálculo estáticas y formularios de Google Forms. Esto genera:
- Dificultad para consultar en tiempo real las materias ofertadas, sus códigos y su disponibilidad (especialmente desde dispositivos móviles).
- Errores de transcripción de códigos de unidades curriculares (ej. `0412101T`, `0415102T`) y duplicidad de registros.
- Falta de validación inmediata (tope de materias, datos del estudiante, comprobante instantáneo).

## 2. Objetivo
Desarrollar una aplicación web sencilla, rápida y responsiva que permita a los estudiantes visualizar las unidades curriculares disponibles e inscribirlas directamente con validación inmediata y emisión de comprobante, alineada con la identidad visual oficial de la UNET.

## 3. Análisis de Tecnologías

| Capa | Tecnología Recomendada | Justificación |
| :--- | :--- | :--- |
| **Frontend** | **React 19 + TypeScript + Vite** | Ecosistema maduro, compilación instantánea, tipado estricto y excelente rendimiento en móviles y escritorio. |
| **Estilos / UI** | **CSS Tokens institucionales / Tailwind CSS** | Permite definir variables exactas del Manual de Identidad UNET (`#0F62AC`, `#91D8F7`) y garantizar contraste WCAG AA sin sobrecarga visual. |
| **Backend (API)** | **Node.js + TypeScript (Fastify o Hono)** | Mismo lenguaje que el frontend, alta velocidad de respuesta, bajo consumo de memoria y validación nativa con Zod. |
| **Base de Datos** | **PostgreSQL + Drizzle ORM / Prisma** (SQLite en desarrollo local) | Integridad referencial estricta para cupos, estudiantes, unidades curriculares e inscripciones (evita sobrecupos con transacciones ACID). |
| **Validación Compartida** | **Zod** | Esquemas compartidos entre frontend y backend para validar cédula, correo `@unet.edu.ve` y códigos de materia. |

## 4. Evaluación Arquitectónica: Monolito en Monorepo vs. 2 Repositorios

### Opción A: Monolito Modular en Monorepo (`npm workspaces`) — **RECOMENDADA**
Estructura:
- `apps/web` (Frontend React + Vite)
- `apps/api` (Backend REST/JSON)
- `packages/shared` (Tipos TypeScript, catálogo base y validaciones Zod)

**Ventajas:**
- **Contratos sincronizados:** Un cambio en el modelo de `UnidadCurricular` o `Inscripcion` se refleja inmediatamente en frontend y backend sin publicar paquetes externos.
- **Commits y PRs atómicos:** Una funcionalidad completa (UI + API + Spec en OpenSpec) vive en un único historial.
- **Menor fricción operativa:** Un solo CI/CD, un solo `README` y un solo comando para levantar todo el entorno local.

**Desventajas:**
- Si a futuro existen equipos independientes con permisos de repositorio estrictamente aislados, habría que configurar reglas de ownership (`CODEOWNERS`).

### Opción B: 2 Repositorios Separados (`unet-intensivos-web` y `unet-intensivos-api`)
**Ventajas:**
- Desacoplamiento total de ciclos de despliegue y permisos de acceso por repositorio.

**Desventajas:**
- Duplicación de tipos y reglas de validación (o necesidad de mantener un registro npm privado).
- Mayor complejidad para coordinar cambios entre UI y API y mantener sincronizadas las especificaciones OpenSpec.

### Conclusión
Para un sistema universitario de cursos intensivos con un equipo ágil, **el Monorepo modular (con separación lógica entre `apps/web`, `apps/api` y `packages/shared`) es la opción óptima**: ofrece la claridad de separación Frontend/Backend sin la sobrecarga de mantener dos repositorios.
