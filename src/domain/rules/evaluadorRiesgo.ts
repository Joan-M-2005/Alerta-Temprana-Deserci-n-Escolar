import type { Estudiante } from '../entities/estudiante';
import type { SeguimientoAcademico } from '../entities/seguimientoAcademico';
import type { HistorialGeneracional } from '../entities/historialGeneracional';
import type { NivelRiesgo } from '../entities/alertaRiesgo';

/**
 * Motor de predicción y lógica proposicional del sistema.
 *
 * Regla de alerta inmediata:
 *   P := porcentajeAsistencia < 70
 *   Q := parcialesReprobados >= 2
 *   R := semanasSinEntregasConsecutivas >= 3
 *   DisparaAlerta = (P && Q) || R
 *
 * El puntaje (0-100) combina el desempeño actual de las primeras semanas con
 * el historial de las generaciones 2021-2025, dando mayor peso a:
 *   - cuatrimestres 1 a 3,
 *   - distancia al campus mayor a 20 km,
 *   - bachilleratos de origen con alta deserción histórica.
 */

export const UMBRAL_ASISTENCIA = 70;
export const UMBRAL_PARCIALES_REPROBADOS = 2;
export const UMBRAL_SEMANAS_SIN_ENTREGAS = 3;
export const UMBRAL_PUNTAJE_ALERTA = 60;
export const UMBRAL_RIESGO_MEDIO = 40;
export const UMBRAL_RIESGO_ALTO = 70;
export const DISTANCIA_CRITICA_KM = 20;
export const GENERACIONES_HISTORICAS = [2021, 2022, 2023, 2024, 2025] as const;

export interface EntradaEvaluacionRiesgo {
  estudiante: Estudiante;
  seguimiento: SeguimientoAcademico;
  historial: HistorialGeneracional[];
}

export interface DesgloseFactoresRiesgo {
  asistencia: number;
  parciales: number;
  semanasSinEntregas: number;
  entregas: number;
  cuatrimestre: number;
  distancia: number;
  historial: number;
}

export interface ComparativaHistorica {
  bachillerato: string;
  cuatrimestre: number;
  generaciones: number[];
  /** Tasa promedio de deserción del bachillerato/cuatrimestre (0-100). */
  tasaDesercionBachillerato: number;
  /** Tasa promedio de todas las generaciones registradas (0-100). */
  tasaDesercionPromedioInstitucional: number;
  /** Diferencia en puntos porcentuales contra el promedio institucional. */
  diferenciaPuntos: number;
  registrosConsiderados: number;
}

export interface CondicionesRegla {
  /** P: asistencia menor a 70%. */
  asistenciaBaja: boolean;
  /** Q: 2 o más parciales reprobados. */
  parcialesReprobados: boolean;
  /** R: 3 o más semanas consecutivas sin entregar tareas. */
  semanasSinEntregas: boolean;
}

export interface ResultadoEvaluacionRiesgo {
  puntajeRiesgo: number;
  nivelRiesgo: NivelRiesgo;
  reglaProposicionalActiva: boolean;
  condiciones: CondicionesRegla;
  factoresExplicativos: string[];
  desglose: DesgloseFactoresRiesgo;
  comparativaHistorica: ComparativaHistorica;
}

export type EvaluarRiesgo = (entrada: EntradaEvaluacionRiesgo) => ResultadoEvaluacionRiesgo;

const limitar = (valor: number, minimo: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, valor));

const redondear = (valor: number, decimales = 1): number => {
  const factor = 10 ** decimales;
  return Math.round(valor * factor) / factor;
};

const promedio = (valores: number[]): number => {
  if (valores.length === 0) return 0;
  return valores.reduce((suma, valor) => suma + valor, 0) / valores.length;
};

/** Formato numérico sencillo en español (coma decimal, sin ceros sobrantes). */
const formatearNumero = (valor: number, decimales = 1): string => {
  const redondeado = redondear(valor, decimales);
  const texto = Number.isInteger(redondeado)
    ? String(redondeado)
    : redondeado.toFixed(decimales).replace(/0+$/, '').replace(/\.$/, '');
  return texto.replace('.', ',');
};

const mismoTexto = (a: string, b: string): boolean =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Calcula la referencia histórica del estudiante usando las 5 generaciones.
 * Si no hay coincidencia exacta, baja a bachillerato y luego al promedio global.
 */
export function calcularComparativaHistorica(
  estudiante: Estudiante,
  historial: HistorialGeneracional[],
): ComparativaHistorica {
  const generaciones = Array.from(
    new Set(historial.map((registro) => registro.generacion)),
  ).sort((a, b) => a - b);

  const promedioInstitucional = redondear(
    promedio(historial.map((registro) => registro.tasaDesercionHistorica)),
    2,
  );

  const delBachillerato = historial.filter((registro) =>
    mismoTexto(registro.bachilleratoProcedencia, estudiante.bachilleratoProcedencia),
  );

  const coincidenciaExacta = delBachillerato.filter(
    (registro) => registro.cuatrimestre === estudiante.cuatrimestreIngreso,
  );

  const seleccion =
    coincidenciaExacta.length > 0
      ? coincidenciaExacta
      : delBachillerato.length > 0
        ? delBachillerato
        : historial;

  const tasa = redondear(
    promedio(seleccion.map((registro) => registro.tasaDesercionHistorica)),
    2,
  );

  return {
    bachillerato: estudiante.bachilleratoProcedencia,
    cuatrimestre: estudiante.cuatrimestreIngreso,
    generaciones,
    tasaDesercionBachillerato: tasa,
    tasaDesercionPromedioInstitucional: promedioInstitucional,
    diferenciaPuntos: redondear(tasa - promedioInstitucional, 2),
    registrosConsiderados: seleccion.length,
  };
}

const calcularNivel = (puntaje: number): NivelRiesgo => {
  if (puntaje >= UMBRAL_RIESGO_ALTO) return 'alto';
  if (puntaje >= UMBRAL_RIESGO_MEDIO) return 'medio';
  return 'bajo';
};

/** Evalúa el riesgo, activa la regla proposicional y explica los motivos. */
export function evaluarRiesgo(entrada: EntradaEvaluacionRiesgo): ResultadoEvaluacionRiesgo {
  const { estudiante, seguimiento, historial } = entrada;

  const asistencia = limitar(seguimiento.porcentajeAsistencia, 0, 100);
  const parciales = limitar(seguimiento.parcialesReprobados, 0, 10);
  const semanasSinEntregas = limitar(seguimiento.semanasSinEntregasConsecutivas, 0, 15);
  const entregas = limitar(seguimiento.entregasTotalesPorcentaje, 0, 100);
  const cuatrimestre = limitar(estudiante.cuatrimestreIngreso, 1, 10);
  const distancia = Math.max(0, estudiante.distanciaCampusKm);

  const condiciones: CondicionesRegla = {
    asistenciaBaja: asistencia < UMBRAL_ASISTENCIA,
    parcialesReprobados: parciales >= UMBRAL_PARCIALES_REPROBADOS,
    semanasSinEntregas: semanasSinEntregas >= UMBRAL_SEMANAS_SIN_ENTREGAS,
  };

  const reglaProposicionalActiva =
    (condiciones.asistenciaBaja && condiciones.parcialesReprobados) ||
    condiciones.semanasSinEntregas;

  const comparativa = calcularComparativaHistorica(estudiante, historial);

  // Componentes del puntaje (suman hasta 133; se recorta a 100).
  const desglose: DesgloseFactoresRiesgo = {
    asistencia: redondear((100 - asistencia) * 0.5, 2),
    parciales: redondear((Math.min(parciales, 4) / 4) * 25, 2),
    semanasSinEntregas: redondear((Math.min(semanasSinEntregas, 6) / 6) * 20, 2),
    entregas: redondear((100 - entregas) * 0.1, 2),
    cuatrimestre: cuatrimestre <= 3 ? 10 : cuatrimestre <= 6 ? 4 : 0,
    distancia:
      distancia > DISTANCIA_CRITICA_KM
        ? redondear(limitar(5 + ((distancia - DISTANCIA_CRITICA_KM) / 20) * 3, 5, 8), 2)
        : redondear((distancia / DISTANCIA_CRITICA_KM) * 2.5, 2),
    historial: redondear(
      Math.min(10, (comparativa.tasaDesercionBachillerato / 40) * 10),
      2,
    ),
  };

  const suma =
    desglose.asistencia +
    desglose.parciales +
    desglose.semanasSinEntregas +
    desglose.entregas +
    desglose.cuatrimestre +
    desglose.distancia +
    desglose.historial;

  const puntajeRiesgo = redondear(limitar(suma, 0, 100), 1);
  const nivelRiesgo = calcularNivel(puntajeRiesgo);

  const factores: string[] = [];

  if (reglaProposicionalActiva) {
    factores.push(
      'Se activó la regla crítica de alerta: (asistencia menor al 70% y 2 o más parciales reprobados) o 3 o más semanas seguidas sin entregar tareas.',
    );
  }

  if (condiciones.asistenciaBaja) {
    factores.push(
      `Asistencia del ${formatearNumero(asistencia)}%, menor al 70% mínimo requerido.`,
    );
  } else if (asistencia < 85) {
    factores.push(
      `Asistencia del ${formatearNumero(asistencia)}%; supera el mínimo, pero conviene vigilarla de cerca.`,
    );
  }

  if (parciales >= UMBRAL_PARCIALES_REPROBADOS) {
    factores.push(
      `${parciales} parciales reprobados (2 o más es señal de alerta académica).`,
    );
  } else if (parciales === 1) {
    factores.push('1 parcial reprobado; conviene revisar su avance antes del siguiente corte.');
  }

  if (condiciones.semanasSinEntregas) {
    factores.push(
      `${semanasSinEntregas} semanas consecutivas sin entregar tareas (3 o más activan la alerta).`,
    );
  } else if (semanasSinEntregas === 2) {
    factores.push(
      '2 semanas consecutivas sin entregar tareas; está a una semana de activar la alerta.',
    );
  }

  if (entregas < 70) {
    factores.push(
      `Entregas completadas: ${formatearNumero(entregas)}% del total esperado en el periodo.`,
    );
  }

  if (cuatrimestre <= 3) {
    factores.push(
      `Cursa el cuatrimestre ${cuatrimestre}: los cuatrimestres 1 a 3 concentran el mayor riesgo histórico de deserción.`,
    );
  }

  if (distancia > DISTANCIA_CRITICA_KM) {
    factores.push(
      `Vive a ${formatearNumero(distancia)} km del campus (más de 20 km), lo que agrava el riesgo por traslado.`,
    );
  }

  if (comparativa.registrosConsiderados > 0) {
    const anios = comparativa.generaciones.length
      ? `${comparativa.generaciones[0]}-${comparativa.generaciones[comparativa.generaciones.length - 1]}`
      : '2021-2025';
    factores.push(
      `Historial ${anios}: el bachillerato ${comparativa.bachillerato} registró ${formatearNumero(
        comparativa.tasaDesercionBachillerato,
      )}% de deserción en el cuatrimestre ${comparativa.cuatrimestre} (promedio institucional: ${formatearNumero(
        comparativa.tasaDesercionPromedioInstitucional,
      )}%).`,
    );
  }

  if (factores.length === 0) {
    factores.push(
      'Sin factores de riesgo relevantes en las primeras semanas; mantener el monitoreo habitual.',
    );
  }

  return {
    puntajeRiesgo,
    nivelRiesgo,
    reglaProposicionalActiva,
    condiciones,
    factoresExplicativos: factores,
    desglose,
    comparativaHistorica: comparativa,
  };
}
