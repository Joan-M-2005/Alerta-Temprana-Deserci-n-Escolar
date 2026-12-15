import type { Request, Response } from 'express';
import type { Usuario } from '../../../src/domain/entities/usuario';
import type { AlertaTutorVista, DetalleRiesgoEstudiante } from '../../../src/application/dto';
import {
  ErrorNoAutenticado,
  ErrorNoEncontrado,
  ErrorValidacion,
} from '../../../src/domain/errors';
import {
  calcularComparativaHistorica,
  evaluarRiesgo,
} from '../../../src/domain/rules/evaluadorRiesgo';
import {
  validarIntervencion,
  type DatosIntervencion,
} from '../../../src/domain/rules/validaciones';
import { esObjectIdValido } from '../db/index.js';
import { fechaAhoraIso } from './comun.js';
import type { RepositorioSistema } from './repositorio.js';

function tutorActual(req: Request): Usuario {
  if (!req.usuario) throw new ErrorNoAutenticado();
  return req.usuario;
}

const MENSAJE_NO_TUTORADO =
  'No se encontró un estudiante asignado a tu tutoría con ese identificador.';

export function crearTutorController(repositorio: RepositorioSistema) {
  const obtenerAlertas = async (req: Request, res: Response): Promise<void> => {
    const tutor = tutorActual(req);
    const estudiantes = await repositorio.estudiantes.listarPorTutor(tutor.id);
    const estudiantesPorId = new Map(estudiantes.map((estudiante) => [estudiante.id, estudiante]));

    const alertas = await repositorio.alertas.listarPorEstudiantes(
      estudiantes.map((estudiante) => estudiante.id),
    );

    const vistas: AlertaTutorVista[] = alertas
      .filter((alerta) => estudiantesPorId.has(alerta.estudianteId))
      .map((alerta) => {
        const estudiante = estudiantesPorId.get(alerta.estudianteId);
        const semanaActual = estudiante?.semanaActual ?? 0;
        return {
          ...alerta,
          semanaActual,
          enVentanaTemprana: semanaActual >= 1 && semanaActual <= 6,
        };
      })
      .sort((a, b) => {
        if (b.puntajeRiesgo !== a.puntajeRiesgo) return b.puntajeRiesgo - a.puntajeRiesgo;
        return b.fechaGeneracion.localeCompare(a.fechaGeneracion);
      });

    res.status(200).json(vistas);
  };

  const obtenerDetalleRiesgo = async (req: Request, res: Response): Promise<void> => {
    const tutor = tutorActual(req);
    const estudianteId = String(req.params.estudianteId ?? '');

    if (!esObjectIdValido(estudianteId)) {
      throw new ErrorNoEncontrado(MENSAJE_NO_TUTORADO);
    }

    const estudiante = await repositorio.estudiantes.buscarPorIdYTutor(estudianteId, tutor.id);
    if (!estudiante) {
      throw new ErrorNoEncontrado(MENSAJE_NO_TUTORADO);
    }

    const [seguimiento, historial, alerta, intervenciones] = await Promise.all([
      repositorio.seguimientos.obtenerUltimoPorEstudiante(estudiante.id),
      repositorio.historial.listar(),
      repositorio.alertas.masRecientePorEstudiante(estudiante.id),
      repositorio.intervenciones.listarPorEstudiante(estudiante.id),
    ]);

    const evaluacionActual = seguimiento
      ? evaluarRiesgo({ estudiante, seguimiento, historial })
      : null;

    const comparativaHistorica =
      evaluacionActual?.comparativaHistorica ?? calcularComparativaHistorica(estudiante, historial);

    const detalle: DetalleRiesgoEstudiante = {
      estudiante,
      seguimiento,
      alerta,
      evaluacionActual,
      comparativaHistorica,
      intervenciones: [...intervenciones].sort((a, b) =>
        b.fechaRegistro.localeCompare(a.fechaRegistro),
      ),
    };

    res.status(200).json(detalle);
  };

  const obtenerIntervenciones = async (req: Request, res: Response): Promise<void> => {
    const tutor = tutorActual(req);
    const estudianteId = String(req.params.estudianteId ?? '');

    if (!esObjectIdValido(estudianteId)) {
      throw new ErrorNoEncontrado(MENSAJE_NO_TUTORADO);
    }

    const estudiante = await repositorio.estudiantes.buscarPorIdYTutor(estudianteId, tutor.id);
    if (!estudiante) {
      throw new ErrorNoEncontrado(MENSAJE_NO_TUTORADO);
    }

    const intervenciones = await repositorio.intervenciones.listarPorEstudiante(estudiante.id);
    res.status(200).json(
      [...intervenciones].sort((a, b) => b.fechaRegistro.localeCompare(a.fechaRegistro)),
    );
  };

  const registrarIntervencion = async (req: Request, res: Response): Promise<void> => {
    const tutor = tutorActual(req);
    const validacion = validarIntervencion((req.body ?? {}) as DatosIntervencion);
    if (!validacion.valido) {
      throw new ErrorValidacion(validacion.errores);
    }

    const datos = validacion.valor;

    if (!esObjectIdValido(datos.estudianteId)) {
      throw new ErrorNoEncontrado(MENSAJE_NO_TUTORADO);
    }

    const estudiante = await repositorio.estudiantes.buscarPorIdYTutor(
      datos.estudianteId,
      tutor.id,
    );
    if (!estudiante) {
      throw new ErrorNoEncontrado(MENSAJE_NO_TUTORADO);
    }

    if (!esObjectIdValido(datos.alertaId)) {
      throw new ErrorNoEncontrado('No se encontró la alerta indicada para este estudiante.');
    }

    const alerta = await repositorio.alertas.buscarPorId(datos.alertaId);
    if (!alerta || alerta.estudianteId !== datos.estudianteId) {
      throw new ErrorNoEncontrado('No se encontró la alerta indicada para este estudiante.');
    }

    const intervencion = await repositorio.intervenciones.crear({
      alertaId: alerta.id,
      estudianteId: estudiante.id,
      tutorId: tutor.id,
      tipoApoyo: datos.tipoApoyo,
      acuerdos: datos.acuerdos,
      fechaRegistro: fechaAhoraIso(),
    });

    const nuevoEstado = datos.marcarAtendida
      ? 'atendida'
      : alerta.estado === 'pendiente'
        ? 'en_seguimiento'
        : alerta.estado;

    if (nuevoEstado !== alerta.estado) {
      await repositorio.alertas.actualizar(alerta.id, { estado: nuevoEstado });
    }

    res.status(201).json(intervencion);
  };

  return {
    obtenerAlertas,
    obtenerDetalleRiesgo,
    obtenerIntervenciones,
    registrarIntervencion,
  };
}
