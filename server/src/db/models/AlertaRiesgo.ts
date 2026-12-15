import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

export const NIVELES_RIESGO = ['bajo', 'medio', 'alto'] as const;
export const ESTADOS_ALERTA = ['pendiente', 'en_seguimiento', 'atendida'] as const;

const alertaRiesgoSchema = new Schema(
  {
    estudianteId: {
      type: Schema.Types.ObjectId,
      ref: 'Estudiante',
      required: true,
      index: true,
    },
    estudianteNombre: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    matricula: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 20,
    },
    cuatrimestreIngreso: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    puntajeRiesgo: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    nivelRiesgo: {
      type: String,
      required: true,
      enum: NIVELES_RIESGO,
      index: true,
    },
    reglaProposicionalActiva: {
      type: Boolean,
      required: true,
    },
    factoresExplicativos: {
      type: [String],
      required: true,
      default: [],
    },
    estado: {
      type: String,
      required: true,
      enum: ESTADOS_ALERTA,
      default: 'pendiente',
      index: true,
    },
    fechaGeneracion: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    collection: 'alertas_riesgo',
    timestamps: false,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        ret.estudianteId = ret.estudianteId ? String(ret.estudianteId) : ret.estudianteId;
        if (ret.fechaGeneracion instanceof Date) {
          ret.fechaGeneracion = ret.fechaGeneracion.toISOString();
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
        ret.estudianteId = ret.estudianteId ? String(ret.estudianteId) : ret.estudianteId;
        if (ret.fechaGeneracion instanceof Date) {
          ret.fechaGeneracion = ret.fechaGeneracion.toISOString();
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

alertaRiesgoSchema.index({ puntajeRiesgo: -1, fechaGeneracion: -1 });

export type AlertaRiesgo = InferSchemaType<typeof alertaRiesgoSchema> & { id: string };
export type AlertaRiesgoDocument = HydratedDocument<InferSchemaType<typeof alertaRiesgoSchema>>;

export const AlertaRiesgoModel = model('AlertaRiesgo', alertaRiesgoSchema);
