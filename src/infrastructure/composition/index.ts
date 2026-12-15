import type { AccionesSistema } from '../../application/ports/acciones';
import { crearAccionesApi } from '../http/crearAccionesApi';
import { CREDENCIALES_DEMO, crearAccionesMock } from '../mocks';

/**
 * PUNTO ÚNICO de composición del sistema.
 * Las pantallas importan `acciones` desde este archivo y nunca conocen si los
 * datos vienen de localStorage o del servidor real.
 *
 * - VITE_DATA_SOURCE=mock -> datos de prueba persistentes en localStorage.
 * - VITE_DATA_SOURCE=api  -> servidor Express/MongoDB (JWT + RBAC).
 */
const origenConfigurado = (import.meta.env.VITE_DATA_SOURCE ?? 'mock').trim().toLowerCase();

export const MODO_DATOS: 'mock' | 'api' = origenConfigurado === 'api' ? 'api' : 'mock';
export const ES_MODO_MOCK = MODO_DATOS === 'mock';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:3000/api';

export const acciones: AccionesSistema =
  MODO_DATOS === 'api' ? crearAccionesApi(API_BASE_URL) : crearAccionesMock();

export { CREDENCIALES_DEMO };
export type { CredencialDemo } from '../mocks';

// Re-exportes de apoyo para las pantallas (tipos, catálogos y errores).
export type { AccionesSistema } from '../../application/ports/acciones';
export type {
  AlertaTutorVista,
  AnaliticaBachillerato,
  AnaliticaCohorte,
  AnaliticaCuatrimestre,
  DetalleRiesgoEstudiante,
  EstudianteDocenteVista,
  ResultadoRegistroSeguimiento,
} from '../../application/dto';
export type {
  AlertaRiesgo,
  EstadoAlerta,
  Estudiante,
  HistorialGeneracional,
  IntervencionTutoria,
  NivelRiesgo,
  RolUsuario,
  SeguimientoAcademico,
  TipoApoyo,
  Usuario,
} from '../../domain/entities';
export type {
  DatosEstudiante,
  DatosIntervencion,
  DatosLogin,
  DatosSeguimiento,
} from '../../domain/rules/validaciones';

export { TIPOS_APOYO } from '../../domain/entities/intervencionTutoria';
export { NIVELES_RIESGO, ESTADOS_ALERTA } from '../../domain/entities/alertaRiesgo';
export {
  mensajeError,
  erroresPorCampo,
  ErrorAplicacion,
  ErrorValidacion,
  ErrorNoAutenticado,
  ErrorNoPermitido,
  ErrorNoEncontrado,
} from '../../domain/errors';
