import { integer, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

export const unidadesCurricularesTable = pgTable('unidades_curriculares', {
  id: text('id').primaryKey(),
  codigo: text('codigo').notNull(),
  nombre: text('nombre').notNull(),
  carrera: text('carrera').notNull(),
  unidadesCredito: integer('unidades_credito').notNull(),
  estado: text('estado').notNull().default('ofertada'),
  cuposDisponibles: integer('cupos_disponibles').notNull().default(30),
});

export const estudiantesTable = pgTable('estudiantes', {
  cedula: text('cedula').primaryKey(),
  nombreCompleto: text('nombre_completo').notNull(),
  correo: text('correo').notNull(),
  creadoEn: timestamp('creado_en', { withTimezone: true }).defaultNow().notNull(),
});

export const inscripcionesTable = pgTable('inscripciones', {
  id: text('id').primaryKey(),
  numeroConfirmacion: text('numero_confirmacion').notNull().unique(),
  estudianteCedula: text('estudiante_cedula')
    .notNull()
    .references(() => estudiantesTable.cedula, { onDelete: 'cascade' }),
  totalUc: integer('total_uc').notNull(),
  creadoEn: timestamp('creado_en', { withTimezone: true }).defaultNow().notNull(),
});

export const inscripcionMateriasTable = pgTable(
  'inscripcion_materias',
  {
    inscripcionId: text('inscripcion_id')
      .notNull()
      .references(() => inscripcionesTable.id, { onDelete: 'cascade' }),
    unidadCurricularId: text('unidad_curricular_id')
      .notNull()
      .references(() => unidadesCurricularesTable.id, { onDelete: 'restrict' }),
  },
  (table) => [primaryKey({ columns: [table.inscripcionId, table.unidadCurricularId] })],
);

export const usuariosTable = pgTable('usuarios', {
  id: text('id').primaryKey(),
  nombre: text('nombre').notNull(),
  correo: text('correo').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  rol: text('rol').notNull().default('operador'),
  creadoEn: timestamp('creado_en', { withTimezone: true }).defaultNow().notNull(),
});
