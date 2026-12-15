import type { DependenciasAplicacion } from '../../dependencies';

/** Cierra la sesión activa (idempotente). */
export function crearCerrarSesion(deps: DependenciasAplicacion) {
  return async (): Promise<void> => {
    await deps.sesion.limpiar();
  };
}
