import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

const historialGeneracionalSchema = new Schema(
  {
    generacion: {
      type: Number,
      required: true,
      min: 2021,
      max: 2025,
    },
    cuatrimestre: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    bachilleratoProcedencia: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    tasaDesercionHistorica: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    umbralDistanciaCriticaKm: {
      type: Number,
      required: true,
      min: 0,
      max: 300,
    },
  },
  {
    collection: 'historial_generaciones',
    timestamps: false,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

historialGeneracionalSchema.index(
  { generacion: 1, cuatrimestre: 1, bachilleratoProcedencia: 1 },
  { unique: true }
);

export type HistorialGeneracional = InferSchemaType<typeof historialGeneracionalSchema> & { id: string };
export type HistorialGeneracionalDocument = HydratedDocument<InferSchemaType<typeof historialGeneracionalSchema>>;

export const HistorialGeneracionalModel = model('HistorialGeneracional', historialGeneracionalSchema);
