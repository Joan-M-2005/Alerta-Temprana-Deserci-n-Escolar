import type { AlertaRiesgo } from '../../domain/entities/alertaRiesgo';
import type { Estudiante } from '../../domain/entities/estudiante';
import type { HistorialGeneracional } from '../../domain/entities/historialGeneracional';
import type { IntervencionTutoria } from '../../domain/entities/intervencionTutoria';
import type { SeguimientoAcademico } from '../../domain/entities/seguimientoAcademico';
import type { Usuario } from '../../domain/entities/usuario';

/** Verificación de correo/contraseña. En el servidor compara hash bcrypt. */
export interface RepositorioAutenticacion {
  verificarCredenciales(correo: string, password: string): Promise<Usuario | null>;
}

export interface RepositorioUsuarios {
  buscarPorId(id: string): Promise<Usuario | null>;
  listarTutores(): Promise<Usuario[]>;
}

export interface RepositorioEstudiantes {
  listar(): Promise<Estudiante[]>;
  buscarPorId(id: string): Promise<Estudiante | null>;
  listarPorTutor(tutorId: string): Promise<Estudiante[]>;
  crear(estudiante: Estudiante): Promise<Estudiante>;
  actualizar(estudiante: Estudiante): Promise<Estudiante>;
  existeMatricula(matricula: string, exceptoId?: string): Promise<boolean>;
}

export interface RepositorioSeguimientos {
  obtenerUltimoPorEstudiante(estudianteId: string): Promise<SeguimientoAcademico | null>;
  guardar(seguimiento: SeguimientoAcademico): Promise<SeguimientoAcademico>;
}

export interface RepositorioAlertas {
  listar(): Promise<AlertaRiesgo[]>;
  buscarPorId(id: string): Promise<AlertaRiesgo | null>;
  obtenerMasRecientePorEstudiante(estudianteId: string): Promise<AlertaRiesgo | null>;
  crear(alerta: AlertaRiesgo): Promise<AlertaRiesgo>;
  actualizar(alerta: AlertaRiesgo): Promise<AlertaRiesgo>;
}

export interface RepositorioIntervenciones {
  listarPorEstudiante(estudianteId: string): Promise<IntervencionTutoria[]>;
  listarPorAlerta(alertaId: string): Promise<IntervencionTutoria[]>;
  crear(intervencion: IntervencionTutoria): Promise<IntervencionTutoria>;
}

export interface RepositorioHistorial {
  listar(): Promise<HistorialGeneracional[]>;
}

/**
 * Persistencia de la sesión. El mock guarda el usuario en localStorage;
 * el servidor real guardará el JWT y lo enviará en Authorization.
 */
export interface SesionPort {
  guardar(usuario: Usuario): Promise<void>;
  obtener(): Promise<Usuario | null>;
  limpiar(): Promise<void>;
}
