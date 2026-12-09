import { randomUUID } from 'node:crypto';
import {
  ComprobanteInscripcion,
  DatosEstudiante,
  UNIDADES_CURRICULARES,
  UnidadCurricular,
  UsuarioAutorizado,
  UsuarioCreadoConClave,
  calcularTotalUC,
  validarAgregadoMateria,
} from '@unet/shared';
import { and, desc, eq, gt, inArray, sql } from 'drizzle-orm';
import { generateRandomPassword, hashPassword, verifyPassword } from './auth.js';
import { requireEnv } from './env.js';
import { NeonDb } from './db/client.js';
import {
  estudiantesTable,
  inscripcionMateriasTable,
  inscripcionesTable,
  unidadesCurricularesTable,
  usuariosTable,
} from './db/schema.js';

export interface EnrollmentRepository {
  readonly mode: 'neon-postgres' | 'in-memory';
  listarUnidadesCurriculares(filtro?: string): Promise<UnidadCurricular[]>;
  crearInscripcion(
    estudiante: DatosEstudiante,
    materiaIds: string[],
  ): Promise<ComprobanteInscripcion>;
  obtenerInscripcionesPorCedula(cedula: string): Promise<ComprobanteInscripcion[]>;
  listarTodasInscripciones(): Promise<ComprobanteInscripcion[]>;
  autenticarUsuario(correo: string, password: string): Promise<UsuarioAutorizado | null>;
  listarUsuarios(): Promise<UsuarioAutorizado[]>;
  crearUsuario(nombre: string, correo: string): Promise<UsuarioCreadoConClave>;
}

export class DomainValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainValidationError';
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

interface UsuarioInterno extends UsuarioAutorizado {
  passwordHash: string;
}

function validarSeleccionCompleta(
  materias: UnidadCurricular[],
  previas: UnidadCurricular[] = [],
): void {
  if (materias.length === 0) {
    throw new DomainValidationError('Debes seleccionar al menos una unidad curricular.');
  }

  const acumuladas: UnidadCurricular[] = [...previas];
  for (const materia of materias) {
    if (materia.cuposDisponibles <= 0) {
      throw new DomainValidationError(`No hay cupos disponibles en "${materia.nombre}".`);
    }
    const error = validarAgregadoMateria(acumuladas, materia);
    if (error) {
      throw new DomainValidationError(error);
    }
    acumuladas.push(materia);
  }
}

export class MemoryEnrollmentRepository implements EnrollmentRepository {
  readonly mode = 'in-memory' as const;
  private materias: UnidadCurricular[] = UNIDADES_CURRICULARES.map((m) => ({ ...m }));
  private inscripciones: ComprobanteInscripcion[] = [];
  private usuarios: UsuarioInterno[] = [
    {
      id: 'admin-inicial',
      nombre: process.env.ADMIN_NAME?.trim() || 'Administrador UNET',
      correo: requireEnv('ADMIN_EMAIL').toLowerCase(),
      rol: 'admin',
      creadoEn: new Date().toISOString(),
      passwordHash: hashPassword(requireEnv('ADMIN_INITIAL_PASSWORD')),
    },
  ];

  async listarUnidadesCurriculares(filtro?: string): Promise<UnidadCurricular[]> {
    const termino = filtro?.trim().toLowerCase();
    if (!termino) return this.materias;
    return this.materias.filter(
      (m) =>
        m.nombre.toLowerCase().includes(termino) ||
        m.codigo.toLowerCase().includes(termino) ||
        m.carrera.toLowerCase().includes(termino),
    );
  }

  async crearInscripcion(
    estudiante: DatosEstudiante,
    materiaIds: string[],
  ): Promise<ComprobanteInscripcion> {
    const idsUnicos = [...new Set(materiaIds)];
    if (idsUnicos.length !== materiaIds.length) {
      throw new DomainValidationError('No puedes enviar unidades curriculares duplicadas.');
    }

    const seleccionadas = idsUnicos.map((id) => {
      const encontrada = this.materias.find((m) => m.id === id);
      if (!encontrada) {
        throw new DomainValidationError(`Unidad curricular no encontrada: ${id}`);
      }
      return encontrada;
    });

    const previas = this.inscripciones
      .filter((i) => i.estudiante.cedula === estudiante.cedula)
      .flatMap((i) => i.materias);

    validarSeleccionCompleta(seleccionadas, previas);

    for (const m of seleccionadas) {
      m.cuposDisponibles -= 1;
    }

    const comprobante: ComprobanteInscripcion = {
      numeroConfirmacion: `UNET-INT-${Math.floor(100000 + Math.random() * 900000)}`,
      fechaIso: new Date().toISOString(),
      estudiante,
      materias: seleccionadas.map((m) => ({ ...m })),
      totalUC: calcularTotalUC(seleccionadas),
    };

    this.inscripciones.unshift(comprobante);
    return comprobante;
  }

  async obtenerInscripcionesPorCedula(cedula: string): Promise<ComprobanteInscripcion[]> {
    return this.inscripciones.filter((i) => i.estudiante.cedula === cedula);
  }

  async listarTodasInscripciones(): Promise<ComprobanteInscripcion[]> {
    return this.inscripciones;
  }

  async autenticarUsuario(correo: string, password: string): Promise<UsuarioAutorizado | null> {
    const correoNorm = correo.trim().toLowerCase();
    const encontrado = this.usuarios.find((u) => u.correo.toLowerCase() === correoNorm);
    if (!encontrado || !verifyPassword(password, encontrado.passwordHash)) {
      return null;
    }
    const { passwordHash: _, ...publico } = encontrado;
    return publico;
  }

  async listarUsuarios(): Promise<UsuarioAutorizado[]> {
    return this.usuarios.map(({ passwordHash: _, ...u }) => u);
  }

  async crearUsuario(nombre: string, correo: string): Promise<UsuarioCreadoConClave> {
    const correoNorm = correo.trim().toLowerCase();
    if (this.usuarios.some((u) => u.correo.toLowerCase() === correoNorm)) {
      throw new ConflictError(`Ya existe un usuario registrado con el correo ${correoNorm}.`);
    }

    const passwordGenerada = generateRandomPassword();
    const nuevo: UsuarioInterno = {
      id: randomUUID(),
      nombre: nombre.trim(),
      correo: correoNorm,
      rol: 'operador',
      creadoEn: new Date().toISOString(),
      passwordHash: hashPassword(passwordGenerada),
    };

    this.usuarios.push(nuevo);
    const { passwordHash: _, ...usuario } = nuevo;
    return { usuario, passwordGenerada };
  }
}

export class NeonEnrollmentRepository implements EnrollmentRepository {
  readonly mode = 'neon-postgres' as const;
  constructor(private readonly db: NeonDb) {}

  async listarUnidadesCurriculares(filtro?: string): Promise<UnidadCurricular[]> {
    const rows = await this.db.select().from(unidadesCurricularesTable);
    const mapeadas: UnidadCurricular[] = rows.map((r) => ({
      id: r.id,
      codigo: r.codigo,
      nombre: r.nombre,
      carrera: r.carrera,
      unidadesCredito: r.unidadesCredito,
      estado: 'ofertada',
      cuposDisponibles: r.cuposDisponibles,
    }));

    const termino = filtro?.trim().toLowerCase();
    if (!termino) return mapeadas;
    return mapeadas.filter(
      (m) =>
        m.nombre.toLowerCase().includes(termino) ||
        m.codigo.toLowerCase().includes(termino) ||
        m.carrera.toLowerCase().includes(termino),
    );
  }

  async crearInscripcion(
    estudiante: DatosEstudiante,
    materiaIds: string[],
  ): Promise<ComprobanteInscripcion> {
    const idsUnicos = [...new Set(materiaIds)];
    if (idsUnicos.length !== materiaIds.length) {
      throw new DomainValidationError('No puedes enviar unidades curriculares duplicadas.');
    }

    const rows = await this.db
      .select()
      .from(unidadesCurricularesTable)
      .where(inArray(unidadesCurricularesTable.id, idsUnicos));

    if (rows.length !== idsUnicos.length) {
      throw new DomainValidationError('Una o más unidades curriculares no existen.');
    }

    const seleccionadas: UnidadCurricular[] = rows.map((r) => ({
      id: r.id,
      codigo: r.codigo,
      nombre: r.nombre,
      carrera: r.carrera,
      unidadesCredito: r.unidadesCredito,
      estado: 'ofertada',
      cuposDisponibles: r.cuposDisponibles,
    }));

    const previasInscripciones = await this.obtenerInscripcionesPorCedula(estudiante.cedula);
    const previas = previasInscripciones.flatMap((i) => i.materias);

    validarSeleccionCompleta(seleccionadas, previas);

    const totalUC = calcularTotalUC(seleccionadas);
    const inscripcionId = randomUUID();
    const numeroConfirmacion = `UNET-INT-${Math.floor(100000 + Math.random() * 900000)}`;

    const descontadas: string[] = [];
    try {
      for (const m of seleccionadas) {
        const updated = await this.db
          .update(unidadesCurricularesTable)
          .set({ cuposDisponibles: sql`${unidadesCurricularesTable.cuposDisponibles} - 1` })
          .where(
            and(
              eq(unidadesCurricularesTable.id, m.id),
              gt(unidadesCurricularesTable.cuposDisponibles, 0),
            ),
          )
          .returning({ id: unidadesCurricularesTable.id });

        if (updated.length === 0) {
          throw new DomainValidationError(`No hay cupos disponibles en "${m.nombre}".`);
        }
        descontadas.push(m.id);
      }

      await this.db
        .insert(estudiantesTable)
        .values({
          cedula: estudiante.cedula,
          nombreCompleto: estudiante.nombreCompleto,
          correo: estudiante.correo,
        })
        .onConflictDoUpdate({
          target: estudiantesTable.cedula,
          set: {
            nombreCompleto: estudiante.nombreCompleto,
            correo: estudiante.correo,
          },
        });

      await this.db.insert(inscripcionesTable).values({
        id: inscripcionId,
        numeroConfirmacion,
        estudianteCedula: estudiante.cedula,
        totalUc: totalUC,
      });

      await this.db.insert(inscripcionMateriasTable).values(
        seleccionadas.map((m) => ({
          inscripcionId,
          unidadCurricularId: m.id,
        })),
      );
    } catch (err) {
      for (const id of descontadas) {
        await this.db
          .update(unidadesCurricularesTable)
          .set({ cuposDisponibles: sql`${unidadesCurricularesTable.cuposDisponibles} + 1` })
          .where(eq(unidadesCurricularesTable.id, id));
      }
      throw err;
    }

    return {
      numeroConfirmacion,
      fechaIso: new Date().toISOString(),
      estudiante,
      materias: seleccionadas,
      totalUC,
    };
  }

  private async hidratarInscripciones(
    inscs: (typeof inscripcionesTable.$inferSelect)[],
  ): Promise<ComprobanteInscripcion[]> {
    const resultado: ComprobanteInscripcion[] = [];
    for (const insc of inscs) {
      const est = await this.db
        .select()
        .from(estudiantesTable)
        .where(eq(estudiantesTable.cedula, insc.estudianteCedula));
      if (est.length === 0) continue;

      const relaciones = await this.db
        .select()
        .from(inscripcionMateriasTable)
        .where(eq(inscripcionMateriasTable.inscripcionId, insc.id));
      const matIds = relaciones.map((r) => r.unidadCurricularId);
      const mats =
        matIds.length > 0
          ? await this.db
              .select()
              .from(unidadesCurricularesTable)
              .where(inArray(unidadesCurricularesTable.id, matIds))
          : [];

      resultado.push({
        numeroConfirmacion: insc.numeroConfirmacion,
        fechaIso: insc.creadoEn.toISOString(),
        estudiante: {
          cedula: est[0].cedula,
          nombreCompleto: est[0].nombreCompleto,
          correo: est[0].correo,
        },
        materias: mats.map((r) => ({
          id: r.id,
          codigo: r.codigo,
          nombre: r.nombre,
          carrera: r.carrera,
          unidadesCredito: r.unidadesCredito,
          estado: 'ofertada',
          cuposDisponibles: r.cuposDisponibles,
        })),
        totalUC: insc.totalUc,
      });
    }
    return resultado;
  }

  async obtenerInscripcionesPorCedula(cedula: string): Promise<ComprobanteInscripcion[]> {
    const inscs = await this.db
      .select()
      .from(inscripcionesTable)
      .where(eq(inscripcionesTable.estudianteCedula, cedula))
      .orderBy(desc(inscripcionesTable.creadoEn));
    return this.hidratarInscripciones(inscs);
  }

  async listarTodasInscripciones(): Promise<ComprobanteInscripcion[]> {
    const inscs = await this.db
      .select()
      .from(inscripcionesTable)
      .orderBy(desc(inscripcionesTable.creadoEn));
    return this.hidratarInscripciones(inscs);
  }

  async autenticarUsuario(correo: string, password: string): Promise<UsuarioAutorizado | null> {
    const correoNorm = correo.trim().toLowerCase();
    const rows = await this.db
      .select()
      .from(usuariosTable)
      .where(eq(usuariosTable.correo, correoNorm));
    if (rows.length === 0) return null;

    const u = rows[0];
    if (!verifyPassword(password, u.passwordHash)) return null;

    return {
      id: u.id,
      nombre: u.nombre,
      correo: u.correo,
      rol: u.rol === 'admin' ? 'admin' : 'operador',
      creadoEn: u.creadoEn.toISOString(),
    };
  }

  async listarUsuarios(): Promise<UsuarioAutorizado[]> {
    const rows = await this.db
      .select()
      .from(usuariosTable)
      .orderBy(desc(usuariosTable.creadoEn));
    return rows.map((u) => ({
      id: u.id,
      nombre: u.nombre,
      correo: u.correo,
      rol: u.rol === 'admin' ? 'admin' : 'operador',
      creadoEn: u.creadoEn.toISOString(),
    }));
  }

  async crearUsuario(nombre: string, correo: string): Promise<UsuarioCreadoConClave> {
    const correoNorm = correo.trim().toLowerCase();
    const existentes = await this.db
      .select()
      .from(usuariosTable)
      .where(eq(usuariosTable.correo, correoNorm));
    if (existentes.length > 0) {
      throw new ConflictError(`Ya existe un usuario registrado con el correo ${correoNorm}.`);
    }

    const passwordGenerada = generateRandomPassword();
    const id = randomUUID();
    const [inserted] = await this.db
      .insert(usuariosTable)
      .values({
        id,
        nombre: nombre.trim(),
        correo: correoNorm,
        passwordHash: hashPassword(passwordGenerada),
        rol: 'operador',
      })
      .returning();

    return {
      usuario: {
        id: inserted.id,
        nombre: inserted.nombre,
        correo: inserted.correo,
        rol: inserted.rol === 'admin' ? 'admin' : 'operador',
        creadoEn: inserted.creadoEn.toISOString(),
      },
      passwordGenerada,
    };
  }
}
