import type { AlertaRiesgo } from '../domain/entities/alertaRiesgo';
import type { Estudiante } from '../domain/entities/estudiante';
import type { IntervencionTutoria } from '../domain/entities/intervencionTutoria';
import type { SeguimientoAcademico } from '../domain/entities/seguimientoAcademico';
import type { ComparativaHistorica, ResultadoEvaluacionRiesgo } from '../domain/rules/evaluadorRiesgo';

/** Alerta tal como la consume la bandeja del tutor (incluye semana actual). */
export interface AlertaTutorVista extends AlertaRiesgo {
  semanaActual: number;
  enVentanaTemprana: boolean;
}

/** Estudiante con su seguimiento más reciente para la captura del docente. */
export interface EstudianteDocenteVista {
  estudiante: Estudiante;
  seguimiento: SeguimientoAcademico | null;
}

/** Panel de explicabilidad completo para el tutor. */
export interface DetalleRiesgoEstudiante {
  estudiante: Estudiante;
  seguimiento: SeguimientoAcademico | null;
  alerta: AlertaRiesgo | null;
  evaluacionActual: ResultadoEvaluacionRiesgo | null;
  comparativaHistorica: ComparativaHistorica;
  intervenciones: IntervencionTutoria[];
}

/**
 * Confirmación que recibe el docente al guardar.
 * NUNCA incluye puntajes, niveles ni alertas de riesgo (regla ética).
 */
export interface ResultadoRegistroSeguimiento {
  seguimientoId: string;
  estudianteId: string;
  mensaje: string;
  actualizadoEn: string;
}

export interface AnaliticaCuatrimestre {
  cuatrimestre: number;
  totalEstudiantes: number;
  estudiantesConAlerta: number;
  estudiantesRiesgoAlto: number;
  estudiantesRiesgoMedio: number;
  promedioPuntajeRiesgo: number;
  alertasPendientes: number;
  alertasEnSeguimiento: number;
  alertasAtendidas: number;
  /** Porcentaje de alertas atendidas sobre el total de alertas del cuatrimestre. */
  tasaAtencion: number;
  /** Retención histórica estimada (100 - deserción histórica promedio). */
  tasaRetencionEstimada: number;
  tasaDesercionHistoricaPromedio: number;
}

export interface AnaliticaBachillerato {
  bachillerato: string;
  totalEstudiantes: number;
  estudiantesConAlerta: number;
  promedioPuntajeRiesgo: number;
  /** Retención histórica estimada (100 - deserción histórica promedio). */
  tasaRetencionEstimada: number;
  tasaDesercionHistoricaPromedio: number;
}

export interface AnaliticaCohorte {
  generadoEn: string;
  totalEstudiantes: number;
  totalAlertas: number;
  alertasPendientes: number;
  alertasEnSeguimiento: number;
  alertasAtendidas: number;
  tasaAtencionGlobal: number;
  totalTutores: number;
  generacionesHistoricas: number[];
  porCuatrimestre: AnaliticaCuatrimestre[];
  porBachillerato: AnaliticaBachillerato[];
}
