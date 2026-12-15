import type { AccionesSistema } from '../../application/ports/acciones';

const MENSAJE_NO_DISPONIBLE =
  'La conexión con el servidor real aún no está implementada. ' +
  'Usa VITE_DATA_SOURCE=mock o conecta la API real desde src/infrastructure/composition.';

/**
 * Placeholder del modo API (VITE_DATA_SOURCE=api).
 *
 * El Agente Backend reemplazará esta fábrica por una que consuma
 * `src/infrastructure/http/` enviando el token JWT en
 * `Authorization: Bearer <token>`.
 *
 * Mientras la API no esté conectada, cada acción falla con un mensaje claro
 * en lugar de romper el arranque de la aplicación.
 */
export function crearAccionesApi(_baseUrl: string): AccionesSistema {
  const noDisponible = (): never => {
    throw new Error(MENSAJE_NO_DISPONIBLE);
  };

  return {
    modo: 'api',
    acceso: {
      login: async () => noDisponible(),
      cerrarSesion: async () => noDisponible(),
      obtenerSesionActual: async () => noDisponible(),
    },
    tutor: {
      obtenerAlertas: async () => noDisponible(),
      obtenerDetalleRiesgo: async () => noDisponible(),
      registrarIntervencion: async () => noDisponible(),
      obtenerIntervenciones: async () => noDisponible(),
    },
    docente: {
      obtenerEstudiantes: async () => noDisponible(),
      registrarSeguimiento: async () => noDisponible(),
    },
    coordinador: {
      listarEstudiantes: async () => noDisponible(),
      registrarEstudiante: async () => noDisponible(),
      editarEstudiante: async () => noDisponible(),
      asignarTutor: async () => noDisponible(),
      obtenerAnalitica: async () => noDisponible(),
      obtenerTutores: async () => noDisponible(),
    },
  };
}
