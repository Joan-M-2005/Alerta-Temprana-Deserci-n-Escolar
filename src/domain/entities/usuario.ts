/** Roles disponibles en el Sistema de Alerta Temprana. */
export type RolUsuario = 'tutor' | 'docente' | 'coordinador';

export const ROLES_USUARIO: readonly RolUsuario[] = ['tutor', 'docente', 'coordinador'] as const;

/**
 * Usuario del sistema. La contraseña NUNCA forma parte de la entidad pública:
 * solo viaja en las credenciales de alta/inicio de sesión y se valida en el
 * repositorio de autenticación (hash bcrypt en el servidor real).
 */
export interface Usuario {
  id: string;
  nombre: string;
  correo: string;
  rol: RolUsuario;
}
