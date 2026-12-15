import type {
  AlertaTutorVista,
  AnaliticaCohorte,
  DetalleRiesgoEstudiante,
  EstudianteDocenteVista,
  ResultadoRegistroSeguimiento,
} from '../dto';
import type { Estudiante } from '../../domain/entities/estudiante';
import type { IntervencionTutoria } from '../../domain/entities/intervencionTutoria';
import type { Usuario } from '../../domain/entities/usuario';
import type {
  DatosEstudiante,
  DatosIntervencion,
  DatosLogin,
  DatosSeguimiento,
} from '../../domain/rules/validaciones';

/**
 * Contrato único que consume la capa de presentación.
 * `src/infrastructure/composition` lo implementa con mocks o con la API real.
 */
export interface AccionesSistema {
  /** Indica de dónde vienen los datos: datos de prueba o servidor real. */
  readonly modo: 'mock' | 'api';

  readonly acceso: {
    login(datos: DatosLogin): Promise<Usuario>;
    cerrarSesion(): Promise<void>;
    obtenerSesionActual(): Promise<Usuario | null>;
  };

  readonly tutor: {
    /** Solo alertas de estudiantes asignados al tutor autenticado. */
    obtenerAlertas(): Promise<AlertaTutorVista[]>;
    obtenerDetalleRiesgo(estudianteId: string): Promise<DetalleRiesgoEstudiante>;
    registrarIntervencion(datos: DatosIntervencion): Promise<IntervencionTutoria>;
    obtenerIntervenciones(estudianteId: string): Promise<IntervencionTutoria[]>;
  };

  readonly docente: {
    /** Estudiantes con su último seguimiento. Sin alertas ni puntajes. */
    obtenerEstudiantes(): Promise<EstudianteDocenteVista[]>;
    /**
     * Guarda el seguimiento y actualiza el riesgo por detrás.
     * Devuelve SOLO la confirmación; nunca puntajes ni alertas.
     */
    registrarSeguimiento(
      datos: DatosSeguimiento,
    ): Promise<ResultadoRegistroSeguimiento>;
  };

  readonly coordinador: {
    listarEstudiantes(): Promise<Estudiante[]>;
    registrarEstudiante(datos: DatosEstudiante): Promise<Estudiante>;
    editarEstudiante(id: string, datos: DatosEstudiante): Promise<Estudiante>;
    asignarTutor(estudianteId: string, tutorId: string): Promise<Estudiante>;
    obtenerAnalitica(): Promise<AnaliticaCohorte>;
    obtenerTutores(): Promise<Usuario[]>;
  };

  /** Utilidad exclusiva del modo mock para demostraciones. */
  readonly reiniciarDatosDemo?: () => Promise<void>;
}
