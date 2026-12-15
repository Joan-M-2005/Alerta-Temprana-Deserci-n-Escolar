export const TIPOS_APOYO = [
  'Asesoría Académica',
  'Canalización Psicológica',
  'Gestión de Beca / Transporte',
  'Entrevista Individual',
  'Contacto Familiar',
] as const;

export type TipoApoyo = (typeof TIPOS_APOYO)[number];

/** Apoyo registrado por el tutor para atender una alerta temprana. */
export interface IntervencionTutoria {
  id: string;
  alertaId: string;
  estudianteId: string;
  /** Se inyecta desde la sesión del tutor autenticado. */
  tutorId: string;
  tipoApoyo: TipoApoyo;
  acuerdos: string;
  /** Timestamp ISO-8601. */
  fechaRegistro: string;
}
