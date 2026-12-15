export type NivelRiesgo = 'bajo' | 'medio' | 'alto';
export type EstadoAlerta = 'pendiente' | 'en_seguimiento' | 'atendida';

export const NIVELES_RIESGO: readonly NivelRiesgo[] = ['bajo', 'medio', 'alto'] as const;
export const ESTADOS_ALERTA: readonly EstadoAlerta[] = [
  'pendiente',
  'en_seguimiento',
  'atendida',
] as const;

/**
 * Alerta temprana generada automáticamente por el motor de riesgo.
 * Solo la consultan tutores y coordinadores; el docente nunca la recibe.
 */
export interface AlertaRiesgo {
  id: string;
  estudianteId: string;
  estudianteNombre: string;
  matricula: string;
  cuatrimestreIngreso: number;
  /** Puntaje predictivo (0 a 100). */
  puntajeRiesgo: number;
  nivelRiesgo: NivelRiesgo;
  /** Resultado de (P && Q) || R. */
  reglaProposicionalActiva: boolean;
  /** Motivos claros en español para el tutor. */
  factoresExplicativos: string[];
  estado: EstadoAlerta;
  /** Timestamp ISO-8601. */
  fechaGeneracion: string;
}
