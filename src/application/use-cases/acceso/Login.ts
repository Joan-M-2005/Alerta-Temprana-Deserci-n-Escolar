import type { Usuario } from '../../../domain/entities/usuario';
import { ErrorNoAutenticado, ErrorValidacion } from '../../../domain/errors';
import { validarLogin, type DatosLogin } from '../../../domain/rules/validaciones';
import type { DependenciasAplicacion } from '../../dependencies';

/** Inicia sesión validando correo/contraseña y persiste la sesión. */
export function crearLogin(deps: DependenciasAplicacion) {
  return async (datos: DatosLogin): Promise<Usuario> => {
    const validacion = validarLogin(datos);
    if (!validacion.valido) {
      throw new ErrorValidacion(validacion.errores);
    }

    const usuario = await deps.autenticacion.verificarCredenciales(
      validacion.valor.correo,
      validacion.valor.password,
    );

    if (!usuario) {
      throw new ErrorNoAutenticado(
        'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.',
      );
    }

    await deps.sesion.guardar(usuario);
    return usuario;
  };
}
