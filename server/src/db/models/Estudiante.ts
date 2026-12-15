import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

const estudianteSchema = new Schema(
  {
    matricula: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 5,
      maxlength: 20,
    },
    nombreCompleto: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    cuatrimestreIngreso: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    semanaActual: {
      type: Number,
      required: true,
      min: 1,
      max: 15,
    },
    bachilleratoProcedencia: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    distanciaCampusKm: {
      type: Number,
      required: true,
      min: 0,
      max: 300,
    },
    tutorId: {
      type: Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true,
      index: true,
    },
  },
  {
    collection: 'estudiantes',
    timestamps: false,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        ret.tutorId = ret.tutorId ? String(ret.tutorId) : ret.tutorId;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        ret.tutorId = ret.tutorId ? String(ret.tutorId) : ret.tutorId;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export type Estudiante = InferSchemaType<typeof estudianteSchema> & { id: string };
export type EstudianteDocument = HydratedDocument<InferSchemaType<typeof estudianteSchema>>;

export const EstudianteModel = model('Estudiante', estudianteSchema);
