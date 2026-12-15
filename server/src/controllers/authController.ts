import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ErrorNoAutenticado, ErrorValidacion } from '../../../src/domain/errors';
import { validarLogin, type DatosLogin } from '../../../src/domain/rules/validaciones';
import { revocarToken } from '../middlewares/auth.js';
import type { RepositorioSistema } from './repositorio.js';

const DURACION_TOKEN = '8h';

export function crearAuthController(repositorio: RepositorioSistema, secretoJwt: string) {
  const login = async (req: Request, res: Response): Promise<void> => {
    const validacion = validarLogin((req.body ?? {}) as DatosLogin);
    if (!validacion.valido) {
      throw new ErrorValidacion(validacion.errores);
    }

    const { correo, password } = validacion.valor;
    const usuario = await repositorio.usuarios.buscarPorCorreoConCredenciales(correo);

    if (!usuario) {
      throw new ErrorNoAutenticado(
        'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.',
      );
    }

    const coincide = await bcrypt.compare(password, usuario.passwordHash).catch(() => false);
    if (!coincide) {
      throw new ErrorNoAutenticado(
        'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.',
      );
    }

    const token = jwt.sign(
      { sub: usuario.id, rol: usuario.rol, jti: randomUUID() },
      secretoJwt,
      { expiresIn: DURACION_TOKEN },
    );

    res.status(200).json({
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol,
      },
    });
  };

  const logout = async (req: Request, res: Response): Promise<void> => {
    revocarToken(req.tokenJwt);
    res.status(204).send();
  };

  const sesion = async (req: Request, res: Response): Promise<void> => {
    if (!req.usuario) {
      throw new ErrorNoAutenticado();
    }
    res.status(200).json({ usuario: req.usuario });
  };

  return { login, logout, sesion };
}
