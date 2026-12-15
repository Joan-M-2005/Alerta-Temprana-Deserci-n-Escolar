import type { AlertaRiesgo } from '../../../src/domain/entities/alertaRiesgo';
import type { Estudiante } from '../../../src/domain/entities/estudiante';
import { evaluarRiesgo } from '../../../src/domain/rules/evaluadorRiesgo';
import type { RepositorioSistema } from './repositorio.js';

export const UMBRAL_PUNTAJE_ALERTA = 60;

export function fechaAhoraIso(): string {
  return new Date().toISOString();
}

export function redondear(valor: number, decimales = 1): number {
  const factor = 10 ** decimales;
  return Math.round(valor * factor) / factor;
}

export function promedio(valores: number[]): number {
  if (valores.length === 0) return 0;
  return valores.reduce((suma, valor) => suma + valor, 0) / valores.length;
}

/** Regla del sistema: alerta si (P&&Q)||R o si el puntaje alcanza 60. */
export function debeGenerarAlerta(evaluacion: ReturnType<typeof evaluarRiesgo>): boolean {
  return evaluacion.reglaProposicionalActiva || evaluacion.puntajeRiesgo >= UMBRAL_PUNTAJE_ALERTA;
}

/**
 * Recalcula el riesgo de un estudiante con su último seguimiento.
 * - Si ya tiene alerta, la actualiza conservando su estado de atención.
 * - Si no tiene y se cumple la condición, crea una alerta "pendiente".
 * - Si no hay seguimiento, no hace nada.
 *
 * Esta función es interna: el docente nunca recibe su resultado.
 */
export async function recalcularAlertaEstudiante(
  repositorio: RepositorioSistema,
  estudiante: Estudiante,
): Promise<AlertaRiesgo | null> {
  const seguimiento = await repositorio.seguimientos.obtenerUltimoPorEstudiante(estudiante.id);
  if (!seguimiento) return null;

  const historial = await repositorio.historial.listar();
  const evaluacion = evaluarRiesgo({ estudiante, seguimiento, historial });
  const existente = await repositorio.alertas.masRecientePorEstudiante(estudiante.id);
  const fechaGeneracion = fechaAhoraIso();

  if (existente) {
    return repositorio.alertas.actualizar(existente.id, {
      estudianteNombre: estudiante.nombreCompleto,
      matricula: estudiante.matricula,
      cuatrimestreIngreso: estudiante.cuatrimestreIngreso,
      puntajeRiesgo: evaluacion.puntajeRiesgo,
      nivelRiesgo: evaluacion.nivelRiesgo,
      reglaProposicionalActiva: evaluacion.reglaProposicionalActiva,
      factoresExplicativos: evaluacion.factoresExplicativos,
      fechaGeneracion,
    });
  }

  if (!debeGenerarAlerta(evaluacion)) return null;

  return repositorio.alertas.crear({
    estudianteId: estudiante.id,
    estudianteNombre: estudiante.nombreCompleto,
    matricula: estudiante.matricula,
    cuatrimestreIngreso: estudiante.cuatrimestreIngreso,
    puntajeRiesgo: evaluacion.puntajeRiesgo,
    nivelRiesgo: evaluacion.nivelRiesgo,
    reglaProposicionalActiva: evaluacion.reglaProposicionalActiva,
    factoresExplicativos: evaluacion.factoresExplicativos,
    estado: 'pendiente',
    fechaGeneracion,
  });
}
