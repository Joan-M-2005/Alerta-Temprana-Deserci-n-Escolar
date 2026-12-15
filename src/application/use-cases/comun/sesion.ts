import type { Estudiante } from '../../../domain/entities/estudiante';
import type { RolUsuario, Usuario } from '../../../domain/entities/usuario';
import { ErrorNoEncontrado, ErrorNoAutenticado, ErrorNoPermitido } from '../../../domain/errors';
import type { DependenciasAplicacion } from '../../dependencies';

const NOMBRE_ROL: Record<RolUsuario, string> = {
  tutor: 'tutor',
  docente: 'docente',
  coordinador: 'coordinador',
};

/** Exige una sesión activa y, opcionalmente, uno de los roles permitidos. */
export async function exigirSesion(
  deps: DependenciasAplicacion,
  rolesPermitidos?: RolUsuario[],
): Promise<Usuario> {
  const usuario = await deps.sesion.obtener();

  if (!usuario) {
    throw new ErrorNoAutenticado();
  }

  if (rolesPermitidos && !rolesPermitidos.includes(usuario.rol)) {
    const nombres = rolesPermitidos.map((rol) => NOMBRE_ROL[rol]).join(' o ');
    throw new ErrorNoPermitido(
      `Esta acción es exclusiva del rol ${nombres}. Tu sesión es de ${NOMBRE_ROL[usuario.rol]}.`,
    );
  }

  return usuario;
}

/**
 * Verifica que el estudiante exista y esté asignado al tutor autenticado.
 * Se usa un mensaje de "no encontrado" para no revelar datos de otros grupos.
 */
export async function exigirTutorado(
  deps: DependenciasAplicacion,
  tutor: Usuario,
  estudianteId: string,
): Promise<Estudiante> {
  const estudiante = await deps.estudiantes.buscarPorId(estudianteId);

  if (!estudiante || estudiante.tutorId !== tutor.id) {
    throw new ErrorNoEncontrado(
      'No se encontró un estudiante asignado a tu tutoría con ese identificador.',
    );
  }

  return estudiante;
}
