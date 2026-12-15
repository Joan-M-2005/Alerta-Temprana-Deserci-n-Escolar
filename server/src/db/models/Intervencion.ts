import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

export const TIPOS_APOYO = [
  'Asesoría Académica',
  'Canalización Psicológica',
  'Gestión de Beca / Transporte',
  'Entrevista Individual',
  'Contacto Familiar',
] as const;

const intervencionSchema = new Schema(
  {
    alertaId: {
      type: Schema.Types.ObjectId,
      ref: 'AlertaRiesgo',
      required: true,
      index: true,
    },
    estudianteId: {
      type: Schema.Types.ObjectId,
      ref: 'Estudiante',
      required: true,
      index: true,
    },
    tutorId: {
      type: Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true,
      index: true,
    },
    tipoApoyo: {
      type: String,
      required: true,
      enum: TIPOS_APOYO,
    },
    acuerdos: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 500,
    },
    fechaRegistro: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    collection: 'intervenciones',
    timestamps: false,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        ret.alertaId = ret.alertaId ? String(ret.alertaId) : ret.alertaId;
        ret.estudianteId = ret.estudianteId ? String(ret.estudianteId) : ret.estudianteId;
        ret.tutorId = ret.tutorId ? String(ret.tutorId) : ret.tutorId;
        if (ret.fechaRegistro instanceof Date) {
          ret.fechaRegistro = ret.fechaRegistro.toISOString();
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        ret.alertaId = ret.alertaId ? String(ret.alertaId) : ret.alertaId;
        ret.estudianteId = ret.estudianteId ? String(ret.estudianteId) : ret.estudianteId;
        ret.tutorId = ret.tutorId ? String(ret.tutorId) : ret.tutorId;
        if (ret.fechaRegistro instanceof Date) {
          ret.fechaRegistro = ret.fechaRegistro.toISOString();
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export type Intervencion = InferSchemaType<typeof intervencionSchema> & { id: string };
export type IntervencionDocument = HydratedDocument<InferSchemaType<typeof intervencionSchema>>;

export const IntervencionModel = model('Intervencion', intervencionSchema);
