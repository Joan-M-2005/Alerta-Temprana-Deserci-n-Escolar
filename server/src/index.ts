import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Server } from 'node:http';
import dotenv from 'dotenv';
import { conectarBaseDatos, desconectarBaseDatos, ejecutarSeed } from './db/index.js';
import { crearApp } from './routes/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carga server/.env sin depender del directorio actual del comando.
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const PUERTO = Number.isFinite(Number(process.env.PORT)) ? Number(process.env.PORT) : 3000;

/**
 * Arranque del servidor:
 * 1) carga inicial idempotente de datos de prueba,
 * 2) conexión a MongoDB Atlas,
 * 3) escucha HTTP en el puerto configurado (3000 por defecto).
 */
export async function iniciarServidor(): Promise<Server> {
  console.log('🚀 Iniciando Sistema de Alerta Temprana de Deserción Escolar...');

  try {
    await ejecutarSeed();
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'Error desconocido.';
    console.error('⚠️ No se pudo completar la carga inicial de datos:', mensaje);
  }

  await conectarBaseDatos();

  const app = crearApp();
  const servidor = app.listen(PUERTO, () => {
    console.log(`✅ Servidor escuchando en http://localhost:${PUERTO}`);
    console.log(`   Salud: http://localhost:${PUERTO}/api/salud`);
    console.log('   CORS permitido para http://localhost:5173');
  });

  const apagar = (senal: string) => {
    console.log(`\n${senal} recibido. Cerrando servidor...`);
    servidor.close(() => {
      void desconectarBaseDatos().finally(() => process.exit(0));
    });
  };

  process.once('SIGINT', () => apagar('SIGINT'));
  process.once('SIGTERM', () => apagar('SIGTERM'));

  return servidor;
}

const esEjecucionDirecta =
  process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url;

if (esEjecucionDirecta) {
  iniciarServidor().catch((error) => {
    const mensaje = error instanceof Error ? error.message : 'Error desconocido al iniciar.';
    console.error('❌ No se pudo iniciar el servidor:', mensaje);
    process.exit(1);
  });
}
