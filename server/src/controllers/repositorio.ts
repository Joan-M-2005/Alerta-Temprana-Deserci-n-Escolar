import type {
  AlertaRiesgo,
  EstadoAlerta,
  NivelRiesgo,
} from '../../../src/domain/entities/alertaRiesgo';
import type { Estudiante } from '../../../src/domain/entities/estudiante';
import type { HistorialGeneracional } from '../../../src/domain/entities/historialGeneracional';
import type { IntervencionTutoria } from '../../../src/domain/entities/intervencionTutoria';
import type { SeguimientoAcademico } from '../../../src/domain/entities/seguimientoAcademico';
import type { Usuario } from '../../../src/domain/entities/usuario';

/** Usuario con su hash de contraseña, usado únicamente durante el login. */
export interface UsuarioConCredenciales extends Usuario {
  passwordHash: string;
}

export interface DatosNuevoEstudiante {
  matricula: string;
  nombreCompleto: string;
  cuatrimestreIngreso: number;
  semanaActual: number;
  bachilleratoProcedencia: string;
  distanciaCampusKm: number;
  tutorId: string;
}

export interface DatosNuevoSeguimiento {
  estudianteId: string;
  porcentajeAsistencia: number;
  parcialesReprobados: number;
  semanasSinEntregasConsecutivas: number;
  entregasTotalesPorcentaje: number;
  ultimaActualizacion: string;
}

export interface DatosNuevaAlerta {
  estudianteId: string;
  estudianteNombre: string;
  matricula: string;
  cuatrimestreIngreso: number;
  puntajeRiesgo: number;
  nivelRiesgo: NivelRiesgo;
  reglaProposicionalActiva: boolean;
  factoresExplicativos: string[];
  estado: EstadoAlerta;
  fechaGeneracion: string;
}

export interface CambiosAlerta {
  estudianteNombre?: string;
  matricula?: string;
  cuatrimestreIngreso?: number;
  puntajeRiesgo?: number;
  nivelRiesgo?: NivelRiesgo;
  reglaProposicionalActiva?: boolean;
  factoresExplicativos?: string[];
  estado?: EstadoAlerta;
  fechaGeneracion?: string;
}

export interface DatosNuevaIntervencion {
  alertaId: string;
  estudianteId: string;
  tutorId: string;
  tipoApoyo: IntervencionTutoria['tipoApoyo'];
  acuerdos: string;
  fechaRegistro: string;
}

/**
 * Contrato de acceso a datos que consumen los controladores.
 * La implementación real usa Mongoose; las pruebas usan una versión en memoria.
 */
export interface RepositorioSistema {
  usuarios: {
    buscarPorId(id: string): Promise<Usuario | null>;
    buscarPorCorreoConCredenciales(correo: string): Promise<UsuarioConCredenciales | null>;
    listarTutores(): Promise<Usuario[]>;
  };

  estudiantes: {
    listar(): Promise<Estudiante[]>;
    buscarPorId(id: string): Promise<Estudiante | null>;
    buscarPorIdYTutor(id: string, tutorId: string): Promise<Estudiante | null>;
    listarPorTutor(tutorId: string): Promise<Estudiante[]>;
    crear(datos: DatosNuevoEstudiante): Promise<Estudiante>;
    actualizar(id: string, datos: DatosNuevoEstudiante): Promise<Estudiante | null>;
    actualizarTutor(id: string, tutorId: string): Promise<Estudiante | null>;
    existeMatricula(matricula: string, exceptoId?: string): Promise<boolean>;
  };

  seguimientos: {
    obtenerUltimoPorEstudiante(estudianteId: string): Promise<SeguimientoAcademico | null>;
    listarPorEstudiantes(estudianteIds: string[]): Promise<SeguimientoAcademico[]>;
    guardar(datos: DatosNuevoSeguimiento): Promise<SeguimientoAcademico>;
  };

  alertas: {
    listar(): Promise<AlertaRiesgo[]>;
    listarPorEstudiantes(estudianteIds: string[]): Promise<AlertaRiesgo[]>;
    buscarPorId(id: string): Promise<AlertaRiesgo | null>;
    masRecientePorEstudiante(estudianteId: string): Promise<AlertaRiesgo | null>;
    crear(datos: DatosNuevaAlerta): Promise<AlertaRiesgo>;
    actualizar(id: string, cambios: CambiosAlerta): Promise<AlertaRiesgo | null>;
  };

  intervenciones: {
    listarPorEstudiante(estudianteId: string): Promise<IntervencionTutoria[]>;
    crear(datos: DatosNuevaIntervencion): Promise<IntervencionTutoria>;
  };

  historial: {
    listar(): Promise<HistorialGeneracional[]>;
  };
}
