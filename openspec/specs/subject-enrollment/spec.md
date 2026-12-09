# Especificación: Visualización e Inscripción de Unidades Curriculares

## Requisitos Funcionales

### RF-01: Visualización del Catálogo de Unidades Curriculares
- El sistema DEBE mostrar la lista de unidades curriculares con su **Nombre**, **Carrera**, **Código** (formato `XXXXXXXT`), **Unidades de Crédito (UC)** y estado **Ofertada** (todas las materias del catálogo están ofertadas).
- El usuario DEBE poder buscar en tiempo real por nombre o código de unidad curricular.
- El usuario DEBE poder filtrar por: `Todas` y `Seleccionadas`.

### RF-02: Selección e Inscripción de Materias (Límite de 10 UC y Misma Carrera)
- El estudiante DEBE poder agregar o quitar una unidad curricular con un solo clic (`+ Inscribir` / `Quitar`).
- El sistema DEBE prevenir la inscripción duplicada de la misma materia.
- El sistema DEBE impedir mezclar materias de carreras distintas: *Computación Aplicada* (`0413104T`) y *Computación Aplicada a la Psicología* (`0413105T`) pertenecen a otras carreras y NO pueden combinarse entre sí ni con las materias de *Ingeniería Informática*.
- El sistema DEBE validar en tiempo real el límite del curso intensivo: **máximo 10 Unidades de Crédito (UC)** acumuladas, sin restricción en la cantidad de materias.
- El sistema DEBE mostrar un resumen en tiempo real con el total de créditos acumulados (`Y/10 UC`) y el número de materias seleccionadas.

### RF-03: Datos del Estudiante y Confirmación
- Para confirmar la inscripción, el estudiante DEBE ingresar:
  - Cédula de identidad (solo dígitos, 6 a 9 caracteres).
  - Nombre y Apellido completo.
  - Correo electrónico (preferiblemente `@unet.edu.ve`).
- Al enviar, el sistema DEBE generar un **Comprobante de Inscripción** con número de confirmación único, fecha/hora, datos del estudiante y listado de materias inscritas.
- El comprobante DEBE permitir imprimir o iniciar una nueva consulta/modificación.
