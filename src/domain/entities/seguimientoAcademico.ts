/** Datos académicos capturados por el docente para un estudiante. */
export interface SeguimientoAcademico {
  id: string;
  estudianteId: string;
  /** Porcentaje de asistencia (0 a 100). */
  porcentajeAsistencia: number;
  /** Parciales reprobados en el periodo (0 a 10). */
  parcialesReprobados: number;
  /** Semanas consecutivas sin entregar tareas (0 a 15). */
  semanasSinEntregasConsecutivas: number;
  /** Porcentaje de entregas completadas (0 a 100). */
  entregasTotalesPorcentaje: number;
  /** Timestamp ISO-8601. */
  ultimaActualizacion: string;
}
