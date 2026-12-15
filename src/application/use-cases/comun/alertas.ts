import type { AlertaRiesgo, EstadoAlerta } from '../../../domain/entities/alertaRiesgo';
import type { Estudiante } from '../../../domain/entities/estudiante';
import type {
  ResultadoEvaluacionRiesgo,
} from '../../../domain/rules/evaluadorRiesgo';
import { UMBRAL_PUNTAJE_ALERTA } from '../../../domain/rules/evaluadorRiesgo';
import type { DependenciasAplicacion } from '../../dependencies';

/** Regla del sistema: se genera alerta si la regla proposicional se activa o el puntaje llega a 60. */
export function debeGenerarAlerta(evaluacion: ResultadoEvaluacionRiesgo): boolean {
  return (
    evaluacion.reglaProposicionalActiva ||
    evaluacion.puntajeRiesgo >= UMBRAL_PUNTAJE_ALERTA
  );
}

export function crearAlertaDesdeEvaluacion(
  estudiante: Estudiante,
  evaluacion: ResultadoEvaluacionRiesgo,
  id: string,
  fechaGeneracion: string,
  estado: EstadoAlerta = 'pendiente',
): AlertaRiesgo {
  return {
    id,
    estudianteId: estudiante.id,
    estudianteNombre: estudiante.nombreCompleto,
    matricula: estudiante.matricula,
    cuatrimestreIngreso: estudiante.cuatrimestreIngreso,
    puntajeRiesgo: evaluacion.puntajeRiesgo,
    nivelRiesgo: evaluacion.nivelRiesgo,
    reglaProposicionalActiva: evaluacion.reglaProposicionalActiva,
    factoresExplicativos: evaluacion.factoresExplicativos,
    estado,
    fechaGeneracion,
  };
}

/**
 * Recalcula el riesgo de un estudiante con su último seguimiento.
 * - Si ya tiene alerta, la actualiza conservando su estado de atención.
 * - Si no tiene y se cumple la condición, crea una alerta "pendiente".
 * - Si no hay seguimiento, no hace nada (aún no hay datos para evaluar).
 */
export async function recalcularAlertaEstudiante(
  deps: DependenciasAplicacion,
  estudiante: Estudiante,
): Promise<AlertaRiesgo | null> {
  const seguimiento = await deps.seguimientos.obtenerUltimoPorEstudiante(estudiante.id);
  if (!seguimiento) return null;

  const historial = await deps.historial.listar();
  const evaluacion = deps.evaluarRiesgo({ estudiante, seguimiento, historial });
  const existente = await deps.alertas.obtenerMasRecientePorEstudiante(estudiante.id);
  const fecha = deps.ahora();

  if (existente) {
    return deps.alertas.actualizar({
      ...existente,
      estudianteNombre: estudiante.nombreCompleto,
      matricula: estudiante.matricula,
      cuatrimestreIngreso: estudiante.cuatrimestreIngreso,
      puntajeRiesgo: evaluacion.puntajeRiesgo,
      nivelRiesgo: evaluacion.nivelRiesgo,
      reglaProposicionalActiva: evaluacion.reglaProposicionalActiva,
      factoresExplicativos: evaluacion.factoresExplicativos,
      fechaGeneracion: fecha,
    });
  }

  if (!debeGenerarAlerta(evaluacion)) return null;

  return deps.alertas.crear(
    crearAlertaDesdeEvaluacion(
      estudiante,
      evaluacion,
      deps.generarId('alerta'),
      fecha,
      'pendiente',
    ),
  );
}
