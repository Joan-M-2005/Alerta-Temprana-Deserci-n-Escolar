import type { IntervencionTutoria } from '../../../domain/entities/intervencionTutoria';
import type { DependenciasAplicacion } from '../../dependencies';
import { exigirSesion, exigirTutorado } from '../comun/sesion';

/** Historial de apoyos registrados para un estudiante del tutor. */
export function crearObtenerIntervencionesEstudiante(deps: DependenciasAplicacion) {
  return async (estudianteId: string): Promise<IntervencionTutoria[]> => {
    const tutor = await exigirSesion(deps, ['tutor']);
    await exigirTutorado(deps, tutor, estudianteId);

    const intervenciones = await deps.intervenciones.listarPorEstudiante(estudianteId);
    return [...intervenciones].sort((a, b) =>
      b.fechaRegistro.localeCompare(a.fechaRegistro),
    );
  };
}
