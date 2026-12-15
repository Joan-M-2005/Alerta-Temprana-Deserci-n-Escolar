import { Router } from 'express';
import { crearDocenteController } from '../controllers/docenteController.js';
import { asyncHandler } from '../middlewares/errores.js';
import { permitirRoles } from '../middlewares/roles.js';
import type { ContextoRutas } from './contexto.js';

export function crearDocenteRouter(contexto: ContextoRutas): Router {
  const router = Router();
  const controlador = crearDocenteController(contexto.repositorio);

  router.use(contexto.autenticar);
  router.use(permitirRoles('docente'));

  router.get('/estudiantes', asyncHandler(controlador.obtenerEstudiantes));
  router.post('/seguimientos', asyncHandler(controlador.registrarSeguimiento));

  return router;
}
