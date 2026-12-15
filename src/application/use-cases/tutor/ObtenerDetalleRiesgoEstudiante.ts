import type { DetalleRiesgoEstudiante } from '../../dto';
import type { DependenciasAplicacion } from '../../dependencies';
import { calcularComparativaHistorica } from '../../../domain/rules/evaluadorRiesgo';
import { exigirSesion, exigirTutorado } from '../comun/sesion';

/**
 * Panel de explicabilidad del tutor: datos actuales, evaluación vigente,
 * comparativa con las generaciones 2021-2025 e historial de apoyos.
 */
export function crearObtenerDetalleRiesgoEstudiante(deps: DependenciasAplicacion) {
  return async (estudianteId: string): Promise<DetalleRiesgoEstudiante> => {
    const tutor = await exigirSesion(deps, ['tutor']);
    const estudiante = await exigirTutorado(deps, tutor, estudianteId);

    const [seguimiento, historial, alerta, intervenciones] = await Promise.all([
      deps.seguimientos.obtenerUltimoPorEstudiante(estudiante.id),
      deps.historial.listar(),
      deps.alertas.obtenerMasRecientePorEstudiante(estudiante.id),
      deps.intervenciones.listarPorEstudiante(estudiante.id),
    ]);

    const evaluacionActual = seguimiento
      ? deps.evaluarRiesgo({ estudiante, seguimiento, historial })
      : null;

    const comparativaHistorica =
      evaluacionActual?.comparativaHistorica ?? calcularComparativaHistorica(estudiante, historial);

    return {
      estudiante,
      seguimiento,
      alerta,
      evaluacionActual,
      comparativaHistorica,
      intervenciones: [...intervenciones].sort((a, b) =>
        b.fechaRegistro.localeCompare(a.fechaRegistro),
      ),
    };
  };
}
