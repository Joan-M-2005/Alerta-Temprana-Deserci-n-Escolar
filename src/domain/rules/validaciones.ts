import {
  TIPOS_APOYO,
  type TipoApoyo,
} from '../entities/intervencionTutoria';

/**
 * Validaciones de formularios del sistema.
 * - Todos los textos se recortan con `.trim()`.
 * - Los correos se normalizan a minúsculas.
 * - Los errores se devuelven por campo con mensajes claros en español.
 */

export type ResultadoValidacion<T> =
  | { valido: true; valor: T }
  | { valido: false; errores: Record<string, string> };

export interface DatosLogin {
  correo: string;
  password: string;
}

export interface DatosEstudiante {
  matricula: string;
  nombreCompleto: string;
  cuatrimestreIngreso: number | string;
  semanaActual: number | string;
  bachilleratoProcedencia: string;
  distanciaCampusKm: number | string;
  tutorId: string;
}

export interface DatosEstudianteValidados {
  matricula: string;
  nombreCompleto: string;
  cuatrimestreIngreso: number;
  semanaActual: number;
  bachilleratoProcedencia: string;
  distanciaCampusKm: number;
  tutorId: string;
}

export interface DatosSeguimiento {
  estudianteId: string;
  porcentajeAsistencia: number | string;
  parcialesReprobados: number | string;
  semanasSinEntregasConsecutivas: number | string;
  entregasTotalesPorcentaje: number | string;
}

export interface DatosSeguimientoValidados {
  estudianteId: string;
  porcentajeAsistencia: number;
  parcialesReprobados: number;
  semanasSinEntregasConsecutivas: number;
  entregasTotalesPorcentaje: number;
}

export interface DatosIntervencion {
  alertaId: string;
  estudianteId: string;
  tipoApoyo: TipoApoyo | string;
  acuerdos: string;
  /** Opcional: cierra la alerta como "atendida" al guardar el apoyo. */
  marcarAtendida?: boolean;
}

export interface DatosIntervencionValidados {
  alertaId: string;
  estudianteId: string;
  tipoApoyo: TipoApoyo;
  acuerdos: string;
  marcarAtendida: boolean;
}

export const CORREO_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizarTexto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : '';
}

export function normalizarCorreo(valor: unknown): string {
  return normalizarTexto(valor).toLowerCase();
}

function aNumero(valor: unknown): number | null {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  if (typeof valor === 'string' && valor.trim() !== '') {
    const numero = Number(valor.trim().replace(',', '.'));
    return Number.isFinite(numero) ? numero : null;
  }
  return null;
}

function aEntero(valor: unknown): number | null {
  const numero = aNumero(valor);
  return numero !== null && Number.isInteger(numero) ? numero : null;
}

function tieneLongitud(valor: string, minimo: number, maximo: number): boolean {
  return valor.length >= minimo && valor.length <= maximo;
}

export function validarLogin(datos: DatosLogin): ResultadoValidacion<DatosLogin> {
  const errores: Record<string, string> = {};
  const correo = normalizarCorreo(datos?.correo);
  const password = typeof datos?.password === 'string' ? datos.password : '';

  if (!correo) {
    errores.correo = 'El correo electrónico es obligatorio.';
  } else if (!CORREO_PATTERN.test(correo)) {
    errores.correo = 'Escribe un correo electrónico válido, por ejemplo nombre@institucion.edu.mx.';
  } else if (correo.length > 120) {
    errores.correo = 'El correo no puede superar los 120 caracteres.';
  }

  if (!password) {
    errores.password = 'La contraseña es obligatoria.';
  } else if (password.length < 6) {
    errores.password = 'La contraseña debe tener al menos 6 caracteres.';
  } else if (password.length > 100) {
    errores.password = 'La contraseña no puede superar los 100 caracteres.';
  }

  if (Object.keys(errores).length > 0) return { valido: false, errores };

  return { valido: true, valor: { correo, password } };
}

export function validarEstudiante(
  datos: DatosEstudiante,
): ResultadoValidacion<DatosEstudianteValidados> {
  const errores: Record<string, string> = {};

  const matricula = normalizarTexto(datos?.matricula);
  const nombreCompleto = normalizarTexto(datos?.nombreCompleto);
  const bachilleratoProcedencia = normalizarTexto(datos?.bachilleratoProcedencia);
  const tutorId = normalizarTexto(datos?.tutorId);

  const cuatrimestreIngreso = aEntero(datos?.cuatrimestreIngreso);
  const semanaActual = aEntero(datos?.semanaActual);
  const distanciaCampusKm = aNumero(datos?.distanciaCampusKm);

  if (!matricula) {
    errores.matricula = 'La matrícula es obligatoria.';
  } else if (!tieneLongitud(matricula, 5, 20)) {
    errores.matricula = 'La matrícula debe tener entre 5 y 20 caracteres.';
  } else if (!/^[A-Za-z0-9-]+$/.test(matricula)) {
    errores.matricula = 'La matrícula solo puede contener letras, números y guiones.';
  }

  if (!nombreCompleto) {
    errores.nombreCompleto = 'El nombre completo es obligatorio.';
  } else if (!tieneLongitud(nombreCompleto, 3, 100)) {
    errores.nombreCompleto = 'El nombre completo debe tener entre 3 y 100 caracteres.';
  }

  if (cuatrimestreIngreso === null) {
    errores.cuatrimestreIngreso = 'El cuatrimestre debe ser un número entero entre 1 y 10.';
  } else if (cuatrimestreIngreso < 1 || cuatrimestreIngreso > 10) {
    errores.cuatrimestreIngreso = 'El cuatrimestre debe estar entre 1 y 10.';
  }

  if (semanaActual === null) {
    errores.semanaActual = 'La semana actual debe ser un número entero entre 1 y 15.';
  } else if (semanaActual < 1 || semanaActual > 15) {
    errores.semanaActual = 'La semana actual debe estar entre 1 y 15.';
  }

  if (!bachilleratoProcedencia) {
    errores.bachilleratoProcedencia = 'El bachillerato de procedencia es obligatorio.';
  } else if (!tieneLongitud(bachilleratoProcedencia, 3, 100)) {
    errores.bachilleratoProcedencia =
      'El bachillerato de procedencia debe tener entre 3 y 100 caracteres.';
  }

  if (distanciaCampusKm === null) {
    errores.distanciaCampusKm = 'La distancia al campus debe ser un número entre 0 y 300 km.';
  } else if (distanciaCampusKm < 0) {
    errores.distanciaCampusKm = 'La distancia al campus no puede ser negativa.';
  } else if (distanciaCampusKm > 300) {
    errores.distanciaCampusKm = 'La distancia al campus no puede superar los 300 km.';
  }

  if (!tutorId) {
    errores.tutorId = 'Debes asignar un tutor al estudiante.';
  }

  if (Object.keys(errores).length > 0) return { valido: false, errores };

  return {
    valido: true,
    valor: {
      matricula,
      nombreCompleto,
      cuatrimestreIngreso: cuatrimestreIngreso as number,
      semanaActual: semanaActual as number,
      bachilleratoProcedencia,
      distanciaCampusKm: distanciaCampusKm as number,
      tutorId,
    },
  };
}

export function validarSeguimiento(
  datos: DatosSeguimiento,
): ResultadoValidacion<DatosSeguimientoValidados> {
  const errores: Record<string, string> = {};

  const estudianteId = normalizarTexto(datos?.estudianteId);
  const asistencia = aNumero(datos?.porcentajeAsistencia);
  const parciales = aEntero(datos?.parcialesReprobados);
  const semanas = aEntero(datos?.semanasSinEntregasConsecutivas);
  const entregas = aNumero(datos?.entregasTotalesPorcentaje);

  if (!estudianteId) {
    errores.estudianteId = 'El estudiante es obligatorio.';
  }

  if (asistencia === null) {
    errores.porcentajeAsistencia = 'La asistencia debe ser un número entre 0 y 100.';
  } else if (asistencia < 0 || asistencia > 100) {
    errores.porcentajeAsistencia = 'La asistencia debe estar entre 0% y 100%.';
  }

  if (parciales === null) {
    errores.parcialesReprobados =
      'Los parciales reprobados deben ser un número entero entre 0 y 10.';
  } else if (parciales < 0 || parciales > 10) {
    errores.parcialesReprobados = 'Los parciales reprobados deben estar entre 0 y 10.';
  }

  if (semanas === null) {
    errores.semanasSinEntregasConsecutivas =
      'Las semanas sin entregas deben ser un número entero entre 0 y 15.';
  } else if (semanas < 0 || semanas > 15) {
    errores.semanasSinEntregasConsecutivas =
      'Las semanas sin entregas deben estar entre 0 y 15.';
  }

  if (entregas === null) {
    errores.entregasTotalesPorcentaje =
      'El porcentaje de entregas debe ser un número entre 0 y 100.';
  } else if (entregas < 0 || entregas > 100) {
    errores.entregasTotalesPorcentaje =
      'El porcentaje de entregas debe estar entre 0% y 100%.';
  }

  if (Object.keys(errores).length > 0) return { valido: false, errores };

  return {
    valido: true,
    valor: {
      estudianteId,
      porcentajeAsistencia: asistencia as number,
      parcialesReprobados: parciales as number,
      semanasSinEntregasConsecutivas: semanas as number,
      entregasTotalesPorcentaje: entregas as number,
    },
  };
}

export function validarIntervencion(
  datos: DatosIntervencion,
): ResultadoValidacion<DatosIntervencionValidados> {
  const errores: Record<string, string> = {};

  const alertaId = normalizarTexto(datos?.alertaId);
  const estudianteId = normalizarTexto(datos?.estudianteId);
  const tipoApoyo = normalizarTexto(datos?.tipoApoyo);
  const acuerdos = normalizarTexto(datos?.acuerdos);

  if (!alertaId) {
    errores.alertaId = 'La alerta es obligatoria.';
  }

  if (!estudianteId) {
    errores.estudianteId = 'El estudiante es obligatorio.';
  }

  if (!tipoApoyo) {
    errores.tipoApoyo = 'Selecciona el tipo de apoyo brindado.';
  } else if (!TIPOS_APOYO.includes(tipoApoyo as TipoApoyo)) {
    errores.tipoApoyo = 'Selecciona un tipo de apoyo válido de la lista.';
  }

  if (!acuerdos) {
    errores.acuerdos = 'Los acuerdos son obligatorios.';
  } else if (acuerdos.length < 10) {
    errores.acuerdos = 'Describe los acuerdos con al menos 10 caracteres.';
  } else if (acuerdos.length > 500) {
    errores.acuerdos = 'Los acuerdos no pueden superar los 500 caracteres.';
  }

  if (Object.keys(errores).length > 0) return { valido: false, errores };

  return {
    valido: true,
    valor: {
      alertaId,
      estudianteId,
      tipoApoyo: tipoApoyo as TipoApoyo,
      acuerdos,
      marcarAtendida: Boolean(datos?.marcarAtendida),
    },
  };
}
