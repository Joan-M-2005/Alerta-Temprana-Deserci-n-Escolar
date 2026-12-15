import type { AccionesSistema } from '../../application/ports/acciones';
import { crearCasosDeUso } from '../../application/use-cases';
import { evaluarRiesgo } from '../../domain/rules/evaluadorRiesgo';
import {
  ahoraIso,
  generarId,
  pausaSimulada,
  reiniciarEstado,
} from './almacenLocal';
import { crearRepositoriosMock } from './repositoriosMock';

/**
 * Composición en modo mock: conecta los casos de uso con repositorios
 * respaldados por localStorage y expone el contrato AccionesSistema.
 */
export function crearAccionesMock(): AccionesSistema {
  const repositorios = crearRepositoriosMock();
  const casos = crearCasosDeUso({
    ...repositorios,
    evaluarRiesgo,
    generarId,
    ahora: ahoraIso,
  });

  return {
    modo: 'mock',

    acceso: {
      login: casos.login,
      cerrarSesion: casos.cerrarSesion,
      obtenerSesionActual: casos.obtenerSesionActual,
    },

    tutor: {
      obtenerAlertas: casos.obtenerAlertasTutor,
      obtenerDetalleRiesgo: casos.obtenerDetalleRiesgoEstudiante,
      registrarIntervencion: casos.registrarIntervencion,
      obtenerIntervenciones: casos.obtenerIntervencionesEstudiante,
    },

    docente: {
      obtenerEstudiantes: casos.obtenerEstudiantesDocente,
      registrarSeguimiento: casos.registrarSeguimientoAcademico,
    },

    coordinador: {
      listarEstudiantes: casos.listarEstudiantes,
      registrarEstudiante: casos.registrarEstudiante,
      editarEstudiante: casos.editarEstudiante,
      asignarTutor: casos.asignarTutor,
      obtenerAnalitica: casos.obtenerAnaliticaCohorte,
      obtenerTutores: casos.obtenerTutores,
    },

    reiniciarDatosDemo: async () => {
      await pausaSimulada();
      reiniciarEstado();
    },
  };
}
