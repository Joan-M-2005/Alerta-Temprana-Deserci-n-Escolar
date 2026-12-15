import type { RequestHandler } from 'express';
import type { RolUsuario } from '../../../src/domain/entities/usuario';
import { ErrorNoAutenticado, ErrorNoPermitido } from '../../../src/domain/errors';

const NOMBRE_ROL: Record<RolUsuario, string> = {
  tutor: 'tutor',
  docente: 'docente',
  coordinador: 'coordinador',
};

/**
 * Restringe una ruta a los roles indicados.
 * El docente nunca puede acceder a rutas de alertas/riesgo (403 NO_PERMITIDO).
 */
export function permitirRoles(...roles: RolUsuario[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.usuario) {
      next(new ErrorNoAutenticado());
      return;
    }

    if (!roles.includes(req.usuario.rol)) {
      const permitidos = roles.map((rol) => NOMBRE_ROL[rol]).join(' o ');
      next(
        new ErrorNoPermitido(
          `Esta acción es exclusiva del rol ${permitidos}. Tu sesión es de ${NOMBRE_ROL[req.usuario.rol]}.`,
        ),
      );
      return;
    }

    next();
  };
}
