export {
  evaluarRiesgo,
  calcularComparativaHistorica,
  UMBRAL_ASISTENCIA,
  UMBRAL_PARCIALES_REPROBADOS,
  UMBRAL_SEMANAS_SIN_ENTREGAS,
  UMBRAL_PUNTAJE_ALERTA,
  UMBRAL_RIESGO_MEDIO,
  UMBRAL_RIESGO_ALTO,
  DISTANCIA_CRITICA_KM,
  GENERACIONES_HISTORICAS,
} from './evaluadorRiesgo';

export type {
  EntradaEvaluacionRiesgo,
  ResultadoEvaluacionRiesgo,
  DesgloseFactoresRiesgo,
  ComparativaHistorica,
  CondicionesRegla,
  EvaluarRiesgo,
} from './evaluadorRiesgo';

export {
  validarLogin,
  validarEstudiante,
  validarSeguimiento,
  validarIntervencion,
  normalizarTexto,
  normalizarCorreo,
  CORREO_PATTERN,
} from './validaciones';

export type {
  ResultadoValidacion,
  DatosLogin,
  DatosEstudiante,
  DatosEstudianteValidados,
  DatosSeguimiento,
  DatosSeguimientoValidados,
  DatosIntervencion,
  DatosIntervencionValidados,
} from './validaciones';
