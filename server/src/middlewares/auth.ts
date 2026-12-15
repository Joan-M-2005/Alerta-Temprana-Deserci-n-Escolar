import type { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { ROLES_USUARIO, type RolUsuario, type Usuario } from '../../../src/domain/entities/usuario';
import { ErrorNoAutenticado } from '../../../src/domain/errors';
import { esObjectIdValido } from '../db/index.js';
import type { RepositorioSistema } from '../controllers/repositorio.js';

export interface PayloadJwt extends JwtPayload {
  sub?: string;
  rol?: RolUsuario;
  jti?: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      usuario?: Usuario;
      tokenJwt?: PayloadJwt;
    }
  }
}

/** Tokens revocados en memoria (logout). Se reinicia al reiniciar el servidor. */
const tokensRevocados = new Map<string, number>();

export function revocarToken(payload: PayloadJwt | undefined): void {
  if (!payload?.jti) return;
  const expiracion = typeof payload.exp === 'number' ? payload.exp : Math.floor(Date.now() / 1000) + 3600;
  tokensRevocados.set(payload.jti, expiracion);

  // Limpieza sencilla para no crecer indefinidamente.
  const ahora = Math.floor(Date.now() / 1000);
  for (const [jti, exp] of tokensRevocados) {
    if (exp <= ahora) tokensRevocados.delete(jti);
  }
}

export function tokenEstaRevocado(jti: string | undefined): boolean {
  if (!jti) return false;
  const expiracion = tokensRevocados.get(jti);
  if (expiracion === undefined) return false;
  if (expiracion <= Math.floor(Date.now() / 1000)) {
    tokensRevocados.delete(jti);
    return false;
  }
  return true;
}

export function extraerToken(encabezado: string | undefined): string | null {
  if (!encabezado) return null;
  const [esquema, token] = encabezado.split(' ');
  if (!/^Bearer$/i.test(esquema ?? '') || !token) return null;
  return token.trim() || null;
}

/** Verifica el JWT, carga el usuario (sin contraseña) y lo adjunta a la petición. */
export function crearAutenticacion(
  repositorio: RepositorioSistema,
  secretoJwt: string,
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = extraerToken(req.headers.authorization);
      if (!token) {
        throw new ErrorNoAutenticado('Debes iniciar sesión para continuar.');
      }

      let payload: PayloadJwt;
      try {
        const verificado = jwt.verify(token, secretoJwt);
        if (typeof verificado === 'string') {
          throw new Error('Token con formato inesperado.');
        }
        payload = verificado as PayloadJwt;
      } catch {
        throw new ErrorNoAutenticado('Tu sesión no es válida o expiró. Inicia sesión de nuevo.');
      }

      if (!payload.sub || typeof payload.sub !== 'string' || !esObjectIdValido(payload.sub)) {
        throw new ErrorNoAutenticado('Tu sesión no es válida. Inicia sesión de nuevo.');
      }

      if (!payload.rol || !ROLES_USUARIO.includes(payload.rol)) {
        throw new ErrorNoAutenticado('Tu sesión no tiene un rol válido. Inicia sesión de nuevo.');
      }

      if (tokenEstaRevocado(payload.jti)) {
        throw new ErrorNoAutenticado('Tu sesión fue cerrada. Inicia sesión de nuevo.');
      }

      const usuario = await repositorio.usuarios.buscarPorId(payload.sub);
      if (!usuario) {
        throw new ErrorNoAutenticado('La cuenta de esta sesión ya no está disponible.');
      }

      req.usuario = usuario;
      req.tokenJwt = payload;
      next();
    } catch (error) {
      next(error);
    }
  };
}
