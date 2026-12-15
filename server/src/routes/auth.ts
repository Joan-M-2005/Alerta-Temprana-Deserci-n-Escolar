import { Router } from 'express';
import { crearAuthController } from '../controllers/authController.js';
import { asyncHandler } from '../middlewares/errores.js';
import type { ContextoRutas } from './contexto.js';

export function crearAuthRouter(contexto: ContextoRutas): Router {
  const router = Router();
  const controlador = crearAuthController(contexto.repositorio, contexto.secretoJwt);

  router.post('/login', asyncHandler(controlador.login));
  router.post('/logout', contexto.autenticar, asyncHandler(controlador.logout));
  router.get('/sesion', contexto.autenticar, asyncHandler(controlador.sesion));

  return router;
}
