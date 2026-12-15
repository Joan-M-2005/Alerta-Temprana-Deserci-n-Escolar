import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

export const ROLES_USUARIO = ['tutor', 'docente', 'coordinador'] as const;

const usuarioSchema = new Schema(
  {
    nombre: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    correo: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    // Nunca se expone en consultas normales.
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    rol: {
      type: String,
      required: true,
      enum: ROLES_USUARIO,
      index: true,
    },
  },
  {
    collection: 'usuarios',
    timestamps: false,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

export type Usuario = InferSchemaType<typeof usuarioSchema> & { id: string };
export type UsuarioDocument = HydratedDocument<InferSchemaType<typeof usuarioSchema>>;

export const UsuarioModel = model('Usuario', usuarioSchema);
