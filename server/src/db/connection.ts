import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carga server/.env sin depender del directorio actual desde el que se ejecuta el comando.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function obtenerMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error(
      'No se encontró MONGODB_URI. Configura server/.env (puedes usar server/.env.example como guía).'
    );
  }
  return uri;
}

export function esObjectIdValido(valor: string): boolean {
  return mongoose.Types.ObjectId.isValid(valor);
}

export async function conectarBaseDatos(): Promise<typeof mongoose> {
  const uri = obtenerMongoUri();

  try {
    const conexion = await mongoose.connect(uri);
    console.log('✅ Conexión a MongoDB Atlas exitosa.');
    return conexion;
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'Error desconocido al conectar a MongoDB.';
    console.error('❌ No se pudo conectar a MongoDB Atlas:', mensaje);
    throw error;
  }
}

export async function desconectarBaseDatos(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('Conexión a MongoDB cerrada.');
  }
}
