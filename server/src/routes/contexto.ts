import type { RequestHandler } from 'express';
import type { RepositorioSistema } from '../controllers/repositorio.js';

/** Dependencias compartidas por los routers. */
export interface ContextoRutas {
  repositorio: RepositorioSistema;
  secretoJwt: string;
  autenticar: RequestHandler;
}
