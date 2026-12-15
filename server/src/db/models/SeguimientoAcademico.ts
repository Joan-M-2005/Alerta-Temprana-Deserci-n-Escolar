import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

const seguimientoAcademicoSchema = new Schema(
  {
    estudianteId: {
      type: Schema.Types.ObjectId,
      ref: 'Estudiante',
      required: true,
      index: true,
    },
    porcentajeAsistencia: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    parcialesReprobados: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
    },
    semanasSinEntregasConsecutivas: {
      type: Number,
      required: true,
      min: 0,
      max: 15,
    },
    entregasTotalesPorcentaje: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    ultimaActualizacion: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    collection: 'seguimientos_academicos',
    timestamps: false,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        ret.estudianteId = ret.estudianteId ? String(ret.estudianteId) : ret.estudianteId;
        if (ret.ultimaActualizacion instanceof Date) {
          ret.ultimaActualizacion = ret.ultimaActualizacion.toISOString();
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
        if (ret.ultimaActualizacion instanceof Date) {
          ret.ultimaActualizacion = ret.ultimaActualizacion.toISOString();
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

seguimientoAcademicoSchema.index({ estudianteId: 1, ultimaActualizacion: -1 });

export type SeguimientoAcademico = InferSchemaType<typeof seguimientoAcademicoSchema> & { id: string };
export type SeguimientoAcademicoDocument = HydratedDocument<InferSchemaType<typeof seguimientoAcademicoSchema>>;

export const SeguimientoAcademicoModel = model('SeguimientoAcademico', seguimientoAcademicoSchema);
