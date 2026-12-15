import type { AlertaTutorVista } from '../../dto';
import type { DependenciasAplicacion } from '../../dependencies';
import { exigirSesion } from '../comun/sesion';

/**
 * Bandeja priorizada del tutor: solo alertas de sus estudiantes asignados.
 * Ordena primero por puntaje de riesgo y luego por fecha de generación.
 */
export function crearObtenerAlertasTutor(deps: DependenciasAplicacion) {
  return async (): Promise<AlertaTutorVista[]> => {
    const tutor = await exigirSesion(deps, ['tutor']);

    const estudiantes = await deps.estudiantes.listarPorTutor(tutor.id);
    const estudiantesPorId = new Map(estudiantes.map((estudiante) => [estudiante.id, estudiante]));
    const alertas = await deps.alertas.listar();

    return alertas
      .filter((alerta) => estudiantesPorId.has(alerta.estudianteId))
      .map((alerta) => {
        const estudiante = estudiantesPorId.get(alerta.estudianteId);
        const semanaActual = estudiante?.semanaActual ?? 0;
        return {
          ...alerta,
          semanaActual,
          enVentanaTemprana: semanaActual >= 1 && semanaActual <= 6,
        };
      })
      .sort((a, b) => {
        if (b.puntajeRiesgo !== a.puntajeRiesgo) return b.puntajeRiesgo - a.puntajeRiesgo;
        return b.fechaGeneracion.localeCompare(a.fechaGeneracion);
      });
  };
}
