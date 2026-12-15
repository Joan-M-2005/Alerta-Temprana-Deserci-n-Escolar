import { Router } from 'express';
import { crearTutorController } from '../controllers/tutorController.js';
import { asyncHandler } from '../middlewares/errores.js';
import { permitirRoles } from '../middlewares/roles.js';
import type { ContextoRutas } from './contexto.js';

export function crearTutorRouter(contexto: ContextoRutas): Router {
  const router = Router();
  const controlador = crearTutorController(contexto.repositorio);

  router.use(contexto.autenticar);
  router.use(permitirRoles('tutor'));

  router.get('/alertas', asyncHandler(controlador.obtenerAlertas));
  router.get('/estudiantes/:estudianteId/riesgo', asyncHandler(controlador.obtenerDetalleRiesgo));
  router.get(
    '/estudiantes/:estudianteId/intervenciones',
    asyncHandler(controlador.obtenerIntervenciones),
  );
  router.post('/intervenciones', asyncHandler(controlador.registrarIntervencion));

  return router;
}
