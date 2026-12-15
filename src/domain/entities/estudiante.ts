/** Estudiante monitoreado durante las primeras semanas del cuatrimestre. */
export interface Estudiante {
  id: string;
  matricula: string;
  nombreCompleto: string;
  /** Cuatrimestre que cursa actualmente (1 a 10). */
  cuatrimestreIngreso: number;
  /** Semana del cuatrimestre (1 a 15). La ventana temprana es 1 a 6. */
  semanaActual: number;
  bachilleratoProcedencia: string;
  distanciaCampusKm: number;
  /** Referencia al Usuario con rol "tutor". */
  tutorId: string;
}
