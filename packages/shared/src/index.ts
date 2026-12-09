export type EstadoMateria = 'ofertada';

export interface UnidadCurricular {
  id: string;
  codigo: string;
  nombre: string;
  carrera: string;
  unidadesCredito: number;
  estado: EstadoMateria;
  cuposDisponibles: number;
}

export interface DatosEstudiante {
  cedula: string;
  nombreCompleto: string;
  correo: string;
}

export interface ComprobanteInscripcion {
  numeroConfirmacion: string;
  fechaIso: string;
  estudiante: DatosEstudiante;
  materias: UnidadCurricular[];
  totalUC: number;
}

export type RolUsuario = 'admin' | 'operador';

export interface UsuarioAutorizado {
  id: string;
  nombre: string;
  correo: string;
  rol: RolUsuario;
  creadoEn: string;
}

export interface UsuarioCreadoConClave {
  usuario: UsuarioAutorizado;
  passwordGenerada: string;
}

export interface SesionAuth {
  token: string;
  usuario: UsuarioAutorizado;
}

export const MAX_UC_INTENSIVO = 10;

export const UNIDADES_CURRICULARES: UnidadCurricular[] = [
  {
    id: '0412101T-1',
    codigo: '0412101T',
    nombre: 'Introducción a la Ing. Informática',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 1,
    estado: 'ofertada',
    cuposDisponibles: 28,
  },
  {
    id: '0413104T',
    codigo: '0413104T',
    nombre: 'Computación Aplicada',
    carrera: 'Otras Carreras (Civil / Agronómica)',
    unidadesCredito: 2,
    estado: 'ofertada',
    cuposDisponibles: 18,
  },
  {
    id: '0413105T',
    codigo: '0413105T',
    nombre: 'Computación Aplicada a la Psicología',
    carrera: 'Psicología',
    unidadesCredito: 2,
    estado: 'ofertada',
    cuposDisponibles: 22,
  },
  {
    id: '0415102T',
    codigo: '0415102T',
    nombre: 'Computación I',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 3,
    estado: 'ofertada',
    cuposDisponibles: 15,
  },
  {
    id: '0415201T-comp2',
    codigo: '0415201T',
    nombre: 'Computación II',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 3,
    estado: 'ofertada',
    cuposDisponibles: 24,
  },
  {
    id: '0415201T-prog1',
    codigo: '0415201T',
    nombre: 'Programación I',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 4,
    estado: 'ofertada',
    cuposDisponibles: 20,
  },
  {
    id: '0423305T',
    codigo: '0423305T',
    nombre: 'Teoría General de Sistemas',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 2,
    estado: 'ofertada',
    cuposDisponibles: 30,
  },
  {
    id: '0415405T',
    codigo: '0415405T',
    nombre: 'Programación II',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 3,
    estado: 'ofertada',
    cuposDisponibles: 19,
  },
  {
    id: '0425803T',
    codigo: '0425803T',
    nombre: 'Simulación de Sistemas',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 3,
    estado: 'ofertada',
    cuposDisponibles: 25,
  },
  {
    id: '0423804T',
    codigo: '0423804T',
    nombre: 'Finanzas para Ingenieros',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 2,
    estado: 'ofertada',
    cuposDisponibles: 32,
  },
  {
    id: '0435406T',
    codigo: '0435406T',
    nombre: 'Fundamentos de Lógica Digital',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 3,
    estado: 'ofertada',
    cuposDisponibles: 21,
  },
  {
    id: '0435708T',
    codigo: '0435708T',
    nombre: 'Comunicaciones II',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 3,
    estado: 'ofertada',
    cuposDisponibles: 20,
  },
  {
    id: '0425601T',
    codigo: '0425601T',
    nombre: 'Sistemas de Información I',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 3,
    estado: 'ofertada',
    cuposDisponibles: 26,
  },
  {
    id: '0435709T',
    codigo: '0435709T',
    nombre: 'Compiladores e Intérpretes',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 3,
    estado: 'ofertada',
    cuposDisponibles: 16,
  },
  {
    id: '0423807T',
    codigo: '0423807T',
    nombre: 'Desarrollo Aplicaciones Web',
    carrera: 'Ingeniería Informática',
    unidadesCredito: 2,
    estado: 'ofertada',
    cuposDisponibles: 24,
  },
];

export function calcularTotalUC(materias: UnidadCurricular[]): number {
  return materias.reduce((acc, m) => acc + m.unidadesCredito, 0);
}

export function validarAgregadoMateria(
  seleccionadas: UnidadCurricular[],
  candidata: UnidadCurricular,
): string | null {
  if (seleccionadas.some((m) => m.id === candidata.id)) {
    return 'Esta unidad curricular ya está seleccionada.';
  }
  if (seleccionadas.length > 0 && seleccionadas[0].carrera !== candidata.carrera) {
    return `No puedes combinar materias de carreras distintas (${seleccionadas[0].carrera} y ${candidata.carrera}).`;
  }
  const ucActuales = calcularTotalUC(seleccionadas);
  if (ucActuales + candidata.unidadesCredito > MAX_UC_INTENSIVO) {
    return `Agregar "${candidata.nombre}" (${candidata.unidadesCredito} UC) supera el límite de ${MAX_UC_INTENSIVO} UC.`;
  }
  return null;
}

export function validarDatosEstudiante(datos: DatosEstudiante): string | null {
  const cedulaLimpia = datos.cedula.trim();
  if (!/^\d{6,9}$/.test(cedulaLimpia)) {
    return 'Ingresa una cédula válida (entre 6 y 9 dígitos numéricos).';
  }
  if (datos.nombreCompleto.trim().length < 3) {
    return 'Ingresa tu nombre y apellido completo.';
  }
  const correoLimpio = datos.correo.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
    return 'Ingresa un correo electrónico válido.';
  }
  return null;
}
