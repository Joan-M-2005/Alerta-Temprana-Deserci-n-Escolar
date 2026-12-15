import type { EvaluarRiesgo } from '../domain/rules/evaluadorRiesgo';
import type {
  RepositorioAlertas,
  RepositorioAutenticacion,
  RepositorioEstudiantes,
  RepositorioHistorial,
  RepositorioIntervenciones,
  RepositorioSeguimientos,
  RepositorioUsuarios,
  SesionPort,
} from './ports/repositorios';

/** Dependencias que reciben todos los casos de uso (inyectadas por composition). */
export interface DependenciasAplicacion {
  sesion: SesionPort;
  autenticacion: RepositorioAutenticacion;
  usuarios: RepositorioUsuarios;
  estudiantes: RepositorioEstudiantes;
  seguimientos: RepositorioSeguimientos;
  alertas: RepositorioAlertas;
  intervenciones: RepositorioIntervenciones;
  historial: RepositorioHistorial;
  evaluarRiesgo: EvaluarRiesgo;
  /** Generador de identificadores (UUID en mock y en servidor). */
  generarId: (prefijo: string) => string;
  /** Reloj en formato ISO-8601 para pruebas y trazabilidad. */
  ahora: () => string;
}
