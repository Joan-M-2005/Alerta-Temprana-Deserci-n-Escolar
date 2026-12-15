import {
  AlertaRiesgoModel,
  EstudianteModel,
  HistorialGeneracionalModel,
  IntervencionModel,
  SeguimientoAcademicoModel,
  UsuarioModel,
} from '../db/index.js';
import type { AlertaRiesgo } from '../../../src/domain/entities/alertaRiesgo';
import type { Estudiante } from '../../../src/domain/entities/estudiante';
import type { HistorialGeneracional } from '../../../src/domain/entities/historialGeneracional';
import type { IntervencionTutoria } from '../../../src/domain/entities/intervencionTutoria';
import type { SeguimientoAcademico } from '../../../src/domain/entities/seguimientoAcademico';
import type { Usuario } from '../../../src/domain/entities/usuario';
import type {
  CambiosAlerta,
  DatosNuevaAlerta,
  DatosNuevaIntervencion,
  DatosNuevoEstudiante,
  DatosNuevoSeguimiento,
  RepositorioSistema,
  UsuarioConCredenciales,
} from './repositorio.js';

/**
 * Formas estructurales mínimas de los documentos de Mongoose.
 * Se declaran aquí para no depender de los genéricos internos de `HydratedDocument`
 * (que incluyen las opciones de `toJSON`/`toObject` y rompen la asignabilidad).
 */
interface DocBase {
  _id: unknown;
}

interface UsuarioDocLike extends DocBase {
  nombre: string;
  correo: string;
  rol: string;
  passwordHash?: string;
}

interface EstudianteDocLike extends DocBase {
  matricula: string;
  nombreCompleto: string;
  cuatrimestreIngreso: number;
  semanaActual: number;
  bachilleratoProcedencia: string;
  distanciaCampusKm: number;
  tutorId: unknown;
}

interface SeguimientoDocLike extends DocBase {
  estudianteId: unknown;
  porcentajeAsistencia: number;
  parcialesReprobados: number;
  semanasSinEntregasConsecutivas: number;
  entregasTotalesPorcentaje: number;
  ultimaActualizacion: Date;
}

interface AlertaDocLike extends DocBase {
  estudianteId: unknown;
  estudianteNombre: string;
  matricula: string;
  cuatrimestreIngreso: number;
  puntajeRiesgo: number;
  nivelRiesgo: string;
  reglaProposicionalActiva: boolean;
  factoresExplicativos: string[];
  estado: string;
  fechaGeneracion: Date;
}

interface IntervencionDocLike extends DocBase {
  alertaId: unknown;
  estudianteId: unknown;
  tutorId: unknown;
  tipoApoyo: string;
  acuerdos: string;
  fechaRegistro: Date;
}

interface HistorialDocLike extends DocBase {
  generacion: number;
  cuatrimestre: number;
  bachilleratoProcedencia: string;
  tasaDesercionHistorica: number;
  umbralDistanciaCriticaKm: number;
}

function aEstudiante(doc: EstudianteDocLike): Estudiante {
  return {
    id: String(doc._id),
    matricula: doc.matricula,
    nombreCompleto: doc.nombreCompleto,
    cuatrimestreIngreso: doc.cuatrimestreIngreso,
    semanaActual: doc.semanaActual,
    bachilleratoProcedencia: doc.bachilleratoProcedencia,
    distanciaCampusKm: doc.distanciaCampusKm,
    tutorId: String(doc.tutorId),
  };
}

function aSeguimiento(doc: SeguimientoDocLike): SeguimientoAcademico {
  return {
    id: String(doc._id),
    estudianteId: String(doc.estudianteId),
    porcentajeAsistencia: doc.porcentajeAsistencia,
    parcialesReprobados: doc.parcialesReprobados,
    semanasSinEntregasConsecutivas: doc.semanasSinEntregasConsecutivas,
    entregasTotalesPorcentaje: doc.entregasTotalesPorcentaje,
    ultimaActualizacion: doc.ultimaActualizacion.toISOString(),
  };
}

function aAlerta(doc: AlertaDocLike): AlertaRiesgo {
  return {
    id: String(doc._id),
    estudianteId: String(doc.estudianteId),
    estudianteNombre: doc.estudianteNombre,
    matricula: doc.matricula,
    cuatrimestreIngreso: doc.cuatrimestreIngreso,
    puntajeRiesgo: doc.puntajeRiesgo,
    nivelRiesgo: doc.nivelRiesgo as AlertaRiesgo['nivelRiesgo'],
    reglaProposicionalActiva: doc.reglaProposicionalActiva,
    factoresExplicativos: [...doc.factoresExplicativos],
    estado: doc.estado as AlertaRiesgo['estado'],
    fechaGeneracion: doc.fechaGeneracion.toISOString(),
  };
}

function aIntervencion(doc: IntervencionDocLike): IntervencionTutoria {
  return {
    id: String(doc._id),
    alertaId: String(doc.alertaId),
    estudianteId: String(doc.estudianteId),
    tutorId: String(doc.tutorId),
    tipoApoyo: doc.tipoApoyo as IntervencionTutoria['tipoApoyo'],
    acuerdos: doc.acuerdos,
    fechaRegistro: doc.fechaRegistro.toISOString(),
  };
}

function aHistorial(doc: HistorialDocLike): HistorialGeneracional {
  return {
    id: String(doc._id),
    generacion: doc.generacion,
    cuatrimestre: doc.cuatrimestre,
    bachilleratoProcedencia: doc.bachilleratoProcedencia,
    tasaDesercionHistorica: doc.tasaDesercionHistorica,
    umbralDistanciaCriticaKm: doc.umbralDistanciaCriticaKm,
  };
}

function aUsuario(doc: UsuarioDocLike): Usuario {
  return {
    id: String(doc._id),
    nombre: doc.nombre,
    correo: doc.correo,
    rol: doc.rol as Usuario['rol'],
  };
}

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Implementación del repositorio sobre las colecciones de MongoDB Atlas. */
export function crearRepositorioMongo(): RepositorioSistema {
  return {
    usuarios: {
      async buscarPorId(id) {
        const doc = await UsuarioModel.findById(id);
        return doc ? aUsuario(doc) : null;
      },

      async buscarPorCorreoConCredenciales(correo) {
        const doc = await UsuarioModel.findOne({ correo }).select('+passwordHash');
        if (!doc) return null;

        const conHash = doc as unknown as UsuarioDocLike;
        if (typeof conHash.passwordHash !== 'string') return null;

        return {
          ...aUsuario(doc),
          passwordHash: conHash.passwordHash,
        } satisfies UsuarioConCredenciales;
      },

      async listarTutores() {
        const docs = await UsuarioModel.find({ rol: 'tutor' }).sort({ nombre: 1 });
        return docs.map(aUsuario);
      },
    },

    estudiantes: {
      async listar() {
        const docs = await EstudianteModel.find({}).sort({ nombreCompleto: 1 });
        return docs.map(aEstudiante);
      },

      async buscarPorId(id) {
        const doc = await EstudianteModel.findById(id);
        return doc ? aEstudiante(doc) : null;
      },

      async buscarPorIdYTutor(id, tutorId) {
        const doc = await EstudianteModel.findOne({ _id: id, tutorId });
        return doc ? aEstudiante(doc) : null;
      },

      async listarPorTutor(tutorId) {
        const docs = await EstudianteModel.find({ tutorId }).sort({ nombreCompleto: 1 });
        return docs.map(aEstudiante);
      },

      async crear(datos) {
        const doc = await EstudianteModel.create(datos);
        return aEstudiante(doc);
      },

      async actualizar(id, datos) {
        const doc = await EstudianteModel.findByIdAndUpdate(
          id,
          { $set: datos },
          { new: true, runValidators: true },
        );
        return doc ? aEstudiante(doc) : null;
      },

      async actualizarTutor(id, tutorId) {
        const doc = await EstudianteModel.findByIdAndUpdate(
          id,
          { $set: { tutorId } },
          { new: true, runValidators: true },
        );
        return doc ? aEstudiante(doc) : null;
      },

      async existeMatricula(matricula, exceptoId) {
        const filtro: Record<string, unknown> = {
          matricula: new RegExp(`^${escaparRegex(matricula)}$`, 'i'),
        };
        if (exceptoId) filtro._id = { $ne: exceptoId };
        const encontrado = await EstudianteModel.exists(filtro);
        return Boolean(encontrado);
      },
    },

    seguimientos: {
      async obtenerUltimoPorEstudiante(estudianteId) {
        const doc = await SeguimientoAcademicoModel.findOne({ estudianteId }).sort({
          ultimaActualizacion: -1,
        });
        return doc ? aSeguimiento(doc) : null;
      },

      async listarPorEstudiantes(estudianteIds) {
        if (estudianteIds.length === 0) return [];
        const docs = await SeguimientoAcademicoModel.find({
          estudianteId: { $in: estudianteIds },
        }).sort({ ultimaActualizacion: -1 });
        return docs.map(aSeguimiento);
      },

      async guardar(datos) {
        const doc = await SeguimientoAcademicoModel.create(datos);
        return aSeguimiento(doc);
      },
    },

    alertas: {
      async listar() {
        const docs = await AlertaRiesgoModel.find({});
        return docs.map(aAlerta);
      },

      async listarPorEstudiantes(estudianteIds) {
        if (estudianteIds.length === 0) return [];
        const docs = await AlertaRiesgoModel.find({
          estudianteId: { $in: estudianteIds },
        }).sort({ puntajeRiesgo: -1, fechaGeneracion: -1 });
        return docs.map(aAlerta);
      },

      async buscarPorId(id) {
        const doc = await AlertaRiesgoModel.findById(id);
        return doc ? aAlerta(doc) : null;
      },

      async masRecientePorEstudiante(estudianteId) {
        const doc = await AlertaRiesgoModel.findOne({ estudianteId }).sort({
          fechaGeneracion: -1,
        });
        return doc ? aAlerta(doc) : null;
      },

      async crear(datos: DatosNuevaAlerta) {
        const doc = await AlertaRiesgoModel.create(datos);
        return aAlerta(doc);
      },

      async actualizar(id, cambios: CambiosAlerta) {
        const doc = await AlertaRiesgoModel.findByIdAndUpdate(
          id,
          { $set: cambios },
          { new: true, runValidators: true },
        );
        return doc ? aAlerta(doc) : null;
      },
    },

    intervenciones: {
      async listarPorEstudiante(estudianteId) {
        const docs = await IntervencionModel.find({ estudianteId }).sort({ fechaRegistro: -1 });
        return docs.map(aIntervencion);
      },

      async crear(datos: DatosNuevaIntervencion) {
        const doc = await IntervencionModel.create(datos);
        return aIntervencion(doc);
      },
    },

    historial: {
      async listar() {
        const docs = await HistorialGeneracionalModel.find({}).sort({
          generacion: 1,
          cuatrimestre: 1,
          bachilleratoProcedencia: 1,
        });
        return docs.map(aHistorial);
      },
    },
  };
}
