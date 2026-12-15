import express, { type Express } from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import type { RepositorioSistema } from '../controllers/repositorio.js';
import { crearRepositorioMongo } from '../controllers/repositorioMongo.js';
import { crearAutenticacion } from '../middlewares/auth.js';
import { manejadorErrores, rutaNoEncontrada } from '../middlewares/errores.js';
import { crearAuthRouter } from './auth.js';
import { crearCoordinadorRouter } from './coordinador.js';
import type { ContextoRutas } from './contexto.js';
import { crearDocenteRouter } from './docente.js';
import { crearTutorRouter } from './tutor.js';

const SECRETO_POR_DEFECTO = 'satu-desarrollo-cambia-JWT_SECRET-en-produccion';
const ORIGENES_POR_DEFECTO = ['http://localhost:5173'];

export interface OpcionesApp {
  /** Permite inyectar un repositorio alternativo (pruebas). */
  repositorio?: RepositorioSistema;
  secretoJwt?: string;
  origenesPermitidos?: string[];
}

function origenesConfigurados(): string[] {
  const desdeEnv = process.env.CORS_ORIGIN?.split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);

  return desdeEnv && desdeEnv.length > 0 ? desdeEnv : ORIGENES_POR_DEFECTO;
}

/** Construye la aplicación Express con todas las rutas y middlewares. */
export function crearApp(opciones: OpcionesApp = {}): Express {
  const repositorio = opciones.repositorio ?? crearRepositorioMongo();
  const secretoJwt = opciones.secretoJwt ?? (process.env.JWT_SECRET?.trim() || SECRETO_POR_DEFECTO);
  const origenesPermitidos = opciones.origenesPermitidos ?? origenesConfigurados();

  const app = express();
  app.disable('x-powered-by');

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || origenesPermitidos.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: false,
    }),
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/salud', (_req, res) => {
    res.status(200).json({
      estado: 'ok',
      baseDatos: mongoose.connection.readyState === 1 ? 'conectada' : 'desconectada',
    });
  });

  const contexto: ContextoRutas = {
    repositorio,
    secretoJwt,
    autenticar: crearAutenticacion(repositorio, secretoJwt),
  };

  app.use('/api/auth', crearAuthRouter(contexto));
  app.use('/api/tutor', crearTutorRouter(contexto));
  app.use('/api/docente', crearDocenteRouter(contexto));
  app.use('/api/coordinador', crearCoordinadorRouter(contexto));

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);

  return app;
}
