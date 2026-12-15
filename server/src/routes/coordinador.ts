import { Router } from 'express';
import { crearCoordinadorController } from '../controllers/coordinadorController.js';
import { asyncHandler } from '../middlewares/errores.js';
import { permitirRoles } from '../middlewares/roles.js';
import type { ContextoRutas } from './contexto.js';

export function crearCoordinadorRouter(contexto: ContextoRutas): Router {
  const router = Router();
  const controlador = crearCoordinadorController(contexto.repositorio);

  router.use(contexto.autenticar);
  router.use(permitirRoles('coordinador'));

  router.get('/estudiantes', asyncHandler(controlador.listarEstudiantes));
  router.post('/estudiantes', asyncHandler(controlador.registrarEstudiante));
  router.put('/estudiantes/:id', asyncHandler(controlador.editarEstudiante));
  router.patch('/estudiantes/:id/tutor', asyncHandler(controlador.asignarTutor));
  router.get('/analitica', asyncHandler(controlador.obtenerAnalitica));
  router.get('/tutores', asyncHandler(controlador.obtenerTutores));

  return router;
}
