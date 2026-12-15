import type {
  AlertaTutorVista,
  AnaliticaCohorte,
  DetalleRiesgoEstudiante,
  EstudianteDocenteVista,
  ResultadoRegistroSeguimiento,
} from '../dto';
import type { DependenciasAplicacion } from '../dependencies';
import type { Estudiante } from '../../domain/entities/estudiante';
import type { IntervencionTutoria } from '../../domain/entities/intervencionTutoria';
import type { Usuario } from '../../domain/entities/usuario';
import type {
  DatosEstudiante,
  DatosIntervencion,
  DatosLogin,
  DatosSeguimiento,
} from '../../domain/rules/validaciones';

import { crearCerrarSesion } from './acceso/CerrarSesion';
import { crearLogin } from './acceso/Login';
import { crearObtenerSesionActual } from './acceso/ObtenerSesionActual';
import { crearObtenerAlertasTutor } from './tutor/ObtenerAlertasTutor';
import { crearObtenerDetalleRiesgoEstudiante } from './tutor/ObtenerDetalleRiesgoEstudiante';
import { crearObtenerIntervencionesEstudiante } from './tutor/ObtenerIntervencionesEstudiante';
import { crearRegistrarIntervencion } from './tutor/RegistrarIntervencion';
import { crearObtenerEstudiantesDocente } from './docente/ObtenerEstudiantesDocente';
import { crearRegistrarSeguimientoAcademico } from './docente/RegistrarSeguimientoAcademico';
import { crearGestionarEstudiantes } from './coordinador/GestionarEstudiantes';
import { crearObtenerAnaliticaCohorte } from './coordinador/ObtenerAnaliticaCohorte';
import { crearObtenerTutores } from './coordinador/ObtenerTutores';

/** Casos de uso del sistema, listos para ser expuestos por composition. */
export interface CasosDeUso {
  login(datos: DatosLogin): Promise<Usuario>;
  cerrarSesion(): Promise<void>;
  obtenerSesionActual(): Promise<Usuario | null>;

  obtenerAlertasTutor(): Promise<AlertaTutorVista[]>;
  obtenerDetalleRiesgoEstudiante(estudianteId: string): Promise<DetalleRiesgoEstudiante>;
  registrarIntervencion(datos: DatosIntervencion): Promise<IntervencionTutoria>;
  obtenerIntervencionesEstudiante(estudianteId: string): Promise<IntervencionTutoria[]>;

  obtenerEstudiantesDocente(): Promise<EstudianteDocenteVista[]>;
  registrarSeguimientoAcademico(
    datos: DatosSeguimiento,
  ): Promise<ResultadoRegistroSeguimiento>;

  listarEstudiantes(): Promise<Estudiante[]>;
  registrarEstudiante(datos: DatosEstudiante): Promise<Estudiante>;
  editarEstudiante(id: string, datos: DatosEstudiante): Promise<Estudiante>;
  asignarTutor(estudianteId: string, tutorId: string): Promise<Estudiante>;
  obtenerAnaliticaCohorte(): Promise<AnaliticaCohorte>;
  obtenerTutores(): Promise<Usuario[]>;
}

/** Construye todos los casos de uso con sus dependencias inyectadas. */
export function crearCasosDeUso(deps: DependenciasAplicacion): CasosDeUso {
  const gestion = crearGestionarEstudiantes(deps);

  return {
    login: crearLogin(deps),
    cerrarSesion: crearCerrarSesion(deps),
    obtenerSesionActual: crearObtenerSesionActual(deps),

    obtenerAlertasTutor: crearObtenerAlertasTutor(deps),
    obtenerDetalleRiesgoEstudiante: crearObtenerDetalleRiesgoEstudiante(deps),
    registrarIntervencion: crearRegistrarIntervencion(deps),
    obtenerIntervencionesEstudiante: crearObtenerIntervencionesEstudiante(deps),

    obtenerEstudiantesDocente: crearObtenerEstudiantesDocente(deps),
    registrarSeguimientoAcademico: crearRegistrarSeguimientoAcademico(deps),

    listarEstudiantes: gestion.listar,
    registrarEstudiante: gestion.registrar,
    editarEstudiante: gestion.editar,
    asignarTutor: gestion.asignarTutor,
    obtenerAnaliticaCohorte: crearObtenerAnaliticaCohorte(deps),
    obtenerTutores: crearObtenerTutores(deps),
  };
}
