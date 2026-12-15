/**
 * Dataset histórico de referencia de las 5 generaciones previas (2021-2025).
 * Se usa para ponderar el puntaje predictivo sin sustituir los datos actuales.
 */
export interface HistorialGeneracional {
  id: string;
  /** Año de la generación: 2021, 2022, 2023, 2024 o 2025. */
  generacion: number;
  cuatrimestre: number;
  bachilleratoProcedencia: string;
  /** Tasa histórica de deserción (0 a 100). */
  tasaDesercionHistorica: number;
  /** Distancia al campus a partir de la cual el traslado es crítico. */
  umbralDistanciaCriticaKm: number;
}
