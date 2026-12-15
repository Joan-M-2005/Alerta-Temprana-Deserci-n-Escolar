import type { Usuario } from '../../../domain/entities/usuario';
import type { DependenciasAplicacion } from '../../dependencies';
import { exigirSesion } from '../comun/sesion';

/** Tutores disponibles para asignar estudiantes (solo coordinador). */
export function crearObtenerTutores(deps: DependenciasAplicacion) {
  return async (): Promise<Usuario[]> => {
    await exigirSesion(deps, ['coordinador']);
    const tutores = await deps.usuarios.listarTutores();
    return [...tutores].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  };
}
