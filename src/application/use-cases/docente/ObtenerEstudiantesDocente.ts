import type { EstudianteDocenteVista } from '../../dto';
import type { DependenciasAplicacion } from '../../dependencies';
import { exigirSesion } from '../comun/sesion';

/**
 * Estudiantes para la captura del docente, con su último seguimiento.
 * No incluye alertas, puntajes ni niveles de riesgo (restricción ética).
 */
export function crearObtenerEstudiantesDocente(deps: DependenciasAplicacion) {
  return async (): Promise<EstudianteDocenteVista[]> => {
    await exigirSesion(deps, ['docente']);

    const estudiantes = await deps.estudiantes.listar();
    const vistas = await Promise.all(
      estudiantes.map(async (estudiante) => ({
        estudiante,
        seguimiento: await deps.seguimientos.obtenerUltimoPorEstudiante(estudiante.id),
      })),
    );

    return vistas.sort((a, b) =>
      a.estudiante.nombreCompleto.localeCompare(b.estudiante.nombreCompleto, 'es'),
    );
  };
}
