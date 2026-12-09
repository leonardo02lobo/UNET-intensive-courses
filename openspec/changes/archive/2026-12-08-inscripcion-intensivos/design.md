# Diseño UI/UX e Identidad Visual — UNET

## 1. Estándar de Colores Institucionales (UNET)
Basado en el **Manual de Identidad Visual Corporativa de la UNET** (normativa oficial de la Secretaría):

| Token | Hex | RGB | Uso en la Interfaz |
| :--- | :--- | :--- | :--- |
| `--unet-blue-primary` | `#0F62AC` | `15, 98, 172` | Barra superior institucional, encabezados de tabla, botones primarios, enlaces activos. |
| `--unet-blue-light` | `#91D8F7` | `145, 216, 247` | Acentos secundarios, badges informativos, bordes de enfoque y resaltado sutil. |
| `--unet-white` | `#FFFFFF` | `255, 255, 255` | Fondo de tarjetas, tabla principal, texto sobre azul primario. |
| `--unet-black` | `#000000` | `0, 0, 0` | Títulos de alto contraste y logotipo/texto institucional. |
| `--ui-bg` | `#F4F7FA` | `244, 247, 250` | Fondo general de la aplicación para descanso visual. |
| `--ui-text` | `#1E293B` | `30, 41, 59` | Texto principal de lectura. |
| `--ui-muted` | `#64748B` | `100, 116, 139` | Subtítulos, códigos secundarios y etiquetas de ayuda. |
| `--ui-success-bg` | `#DCFCE7` | `220, 252, 231` | Estado de materia ofertada/prioritaria o inscrita (evolución accesible del verde de la hoja original). |
| `--ui-success-text` | `#166534` | `22, 101, 52` | Texto e icono de confirmación/disponibilidad. |

## 2. Principios de UI Sencilla
1. **Cero fricción respecto a Google Forms:** Todo en una sola pantalla clara dividida en 2 columnas en escritorio (Catálogo a la izquierda, Resumen/Inscripción a la derecha) y flujo vertical natural en móvil.
2. **Búsqueda instantánea:** Filtrar por nombre de unidad curricular (ej. *"Programación"*) o código (ej. *"0415"*), sin tener que hacer scroll infinito en una tabla de Excel.
3. **Feedback inmediato:** Al seleccionar una materia, se resalta visualmente y aparece al instante en el panel de **"Tu Inscripción"** con contador de materias y validación de tope máximo.
4. **Comprobante claro:** Al confirmar, se muestra un comprobante legible con código de referencia, datos del estudiante y lista de materias inscritas.

## 3. Modelo de Datos Inicial (Unidades Curriculares de la Imagen Base)
Extraído directamente de la tabla base proporcionada:
- `0412101T` — Introducción a la Ing. Informática
- `0413104T` — Computación Aplicada (Ofertada / Destacada)
- `0413105T` — Computación Aplicada a la Psicología (Ofertada / Destacada)
- `0415102T` — Computación I (Ofertada / Destacada)
- `0415201T` — Computación II
- `0415201T` — Programación I *(nota: código duplicado en hoja origen, se mantiene referencia visual con identificador único interno)*
- `0423305T` — Teoría General de Sistemas
- `0415405T` — Programación II
- `0425803T` — Simulación de Sistemas
- `0423804T` — Finanzas para Ingenieros
- `0435406T` — Fundamentos de Lógica Digital
- `0435708T` — Comunicaciones II
- `0425601T` — Sistemas de Información I
- `0435709T` — Compiladores e Intérpretes
- `0423807T` — Desarrollo Aplicaciones Web
