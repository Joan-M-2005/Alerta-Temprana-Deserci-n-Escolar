import type { Usuario } from '../../../domain/entities/usuario';
import type { DependenciasAplicacion } from '../../dependencies';

/** Devuelve el usuario de la sesión actual o null si no hay sesión. */
export function crearObtenerSesionActual(deps: DependenciasAplicacion) {
  return async (): Promise<Usuario | null> => {
    return deps.sesion.obtener();
  };
}
