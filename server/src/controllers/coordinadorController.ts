import type { Request, Response } from 'express';
import type {
  AnaliticaBachillerato,
  AnaliticaCohorte,
  AnaliticaCuatrimestre,
} from '../../../src/application/dto';
import type { AlertaRiesgo } from '../../../src/domain/entities/alertaRiesgo';
import type { Estudiante } from '../../../src/domain/entities/estudiante';
import type { HistorialGeneracional } from '../../../src/domain/entities/historialGeneracional';
import type { Usuario } from '../../../src/domain/entities/usuario';
import {
  ErrorNoEncontrado,
  ErrorValidacion,
} from '../../../src/domain/errors';
import {
  normalizarTexto,
  validarEstudiante,
  type DatosEstudiante,
} from '../../../src/domain/rules/validaciones';
import { esObjectIdValido } from '../db/index.js';
import { fechaAhoraIso, promedio, recalcularAlertaEstudiante, redondear } from './comun.js';
import type { RepositorioSistema } from './repositorio.js';

async function verificarTutor(repositorio: RepositorioSistema, tutorId: string): Promise<Usuario> {
  const id = normalizarTexto(tutorId);
  if (!id || !esObjectIdValido(id)) {
    throw new ErrorValidacion({
      tutorId: 'Selecciona un tutor existente de la institución.',
    });
  }

  const tutor = await repositorio.usuarios.buscarPorId(id);
  if (!tutor || tutor.rol !== 'tutor') {
    throw new ErrorValidacion({
      tutorId: 'Selecciona un tutor existente de la institución.',
    });
  }

  return tutor;
}

/** Última alerta por estudiante para no duplicar métricas. */
function ultimaAlertaPorEstudiante(alertas: AlertaRiesgo[]): Map<string, AlertaRiesgo> {
  const mapa = new Map<string, AlertaRiesgo>();
  for (const alerta of alertas) {
    const previa = mapa.get(alerta.estudianteId);
    if (!previa || alerta.fechaGeneracion > previa.fechaGeneracion) {
      mapa.set(alerta.estudianteId, alerta);
    }
  }
  return mapa;
}

function calcularAnalitica(
  estudiantes: Estudiante[],
  alertas: AlertaRiesgo[],
  historial: HistorialGeneracional[],
  tutores: Usuario[],
): AnaliticaCohorte {
  const alertasPorEstudiante = ultimaAlertaPorEstudiante(alertas);
  const todasLasAlertas = Array.from(alertasPorEstudiante.values());

  const cuatrimestres = Array.from(
    new Set(estudiantes.map((estudiante) => estudiante.cuatrimestreIngreso)),
  ).sort((a, b) => a - b);

  const porCuatrimestre: AnaliticaCuatrimestre[] = cuatrimestres.map((cuatrimestre) => {
    const delCuatrimestre = estudiantes.filter(
      (estudiante) => estudiante.cuatrimestreIngreso === cuatrimestre,
    );
    const ids = new Set(delCuatrimestre.map((estudiante) => estudiante.id));
    const alertasCuatrimestre = todasLasAlertas.filter((alerta) => ids.has(alerta.estudianteId));

    const pendientes = alertasCuatrimestre.filter((a) => a.estado === 'pendiente').length;
    const enSeguimiento = alertasCuatrimestre.filter((a) => a.estado === 'en_seguimiento').length;
    const atendidas = alertasCuatrimestre.filter((a) => a.estado === 'atendida').length;

    const desercionHistorica = promedio(
      historial
        .filter((registro) => registro.cuatrimestre === cuatrimestre)
        .map((registro) => registro.tasaDesercionHistorica),
    );

    return {
      cuatrimestre,
      totalEstudiantes: delCuatrimestre.length,
      estudiantesConAlerta: alertasCuatrimestre.length,
      estudiantesRiesgoAlto: alertasCuatrimestre.filter((a) => a.nivelRiesgo === 'alto').length,
      estudiantesRiesgoMedio: alertasCuatrimestre.filter((a) => a.nivelRiesgo === 'medio').length,
      promedioPuntajeRiesgo: redondear(
        promedio(alertasCuatrimestre.map((alerta) => alerta.puntajeRiesgo)),
      ),
      alertasPendientes: pendientes,
      alertasEnSeguimiento: enSeguimiento,
      alertasAtendidas: atendidas,
      tasaAtencion: redondear(
        alertasCuatrimestre.length === 0 ? 0 : (atendidas / alertasCuatrimestre.length) * 100,
      ),
      tasaRetencionEstimada: redondear(100 - desercionHistorica),
      tasaDesercionHistoricaPromedio: redondear(desercionHistorica, 2),
    };
  });

  const bachilleratos = Array.from(
    new Set(estudiantes.map((estudiante) => estudiante.bachilleratoProcedencia)),
  ).sort((a, b) => a.localeCompare(b, 'es'));

  const porBachillerato: AnaliticaBachillerato[] = bachilleratos.map((bachillerato) => {
    const delBachillerato = estudiantes.filter(
      (estudiante) =>
        estudiante.bachilleratoProcedencia.trim().toLowerCase() ===
        bachillerato.trim().toLowerCase(),
    );
    const ids = new Set(delBachillerato.map((estudiante) => estudiante.id));
    const alertasBachillerato = todasLasAlertas.filter((alerta) => ids.has(alerta.estudianteId));

    const desercionHistorica = promedio(
      historial
        .filter(
          (registro) =>
            registro.bachilleratoProcedencia.trim().toLowerCase() ===
            bachillerato.trim().toLowerCase(),
        )
        .map((registro) => registro.tasaDesercionHistorica),
    );

    return {
      bachillerato,
      totalEstudiantes: delBachillerato.length,
      estudiantesConAlerta: alertasBachillerato.length,
      promedioPuntajeRiesgo: redondear(
        promedio(alertasBachillerato.map((alerta) => alerta.puntajeRiesgo)),
      ),
      tasaRetencionEstimada: redondear(100 - desercionHistorica),
      tasaDesercionHistoricaPromedio: redondear(desercionHistorica, 2),
    };
  });

  const pendientes = todasLasAlertas.filter((a) => a.estado === 'pendiente').length;
  const enSeguimiento = todasLasAlertas.filter((a) => a.estado === 'en_seguimiento').length;
  const atendidas = todasLasAlertas.filter((a) => a.estado === 'atendida').length;

  return {
    generadoEn: fechaAhoraIso(),
    totalEstudiantes: estudiantes.length,
    totalAlertas: todasLasAlertas.length,
    alertasPendientes: pendientes,
    alertasEnSeguimiento: enSeguimiento,
    alertasAtendidas: atendidas,
    tasaAtencionGlobal: redondear(
      todasLasAlertas.length === 0 ? 0 : (atendidas / todasLasAlertas.length) * 100,
    ),
    totalTutores: tutores.length,
    generacionesHistoricas: Array.from(
      new Set(historial.map((registro) => registro.generacion)),
    ).sort((a, b) => a - b),
    porCuatrimestre,
    porBachillerato,
  };
}

export function crearCoordinadorController(repositorio: RepositorioSistema) {
  const listarEstudiantes = async (_req: Request, res: Response): Promise<void> => {
    const estudiantes = await repositorio.estudiantes.listar();
    res.status(200).json(
      [...estudiantes].sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto, 'es')),
    );
  };

  const registrarEstudiante = async (req: Request, res: Response): Promise<void> => {
    const validacion = validarEstudiante((req.body ?? {}) as DatosEstudiante);
    if (!validacion.valido) {
      throw new ErrorValidacion(validacion.errores);
    }

    const datos = validacion.valor;
    await verificarTutor(repositorio, datos.tutorId);

    if (await repositorio.estudiantes.existeMatricula(datos.matricula)) {
      throw new ErrorValidacion({
        matricula: 'Ya existe un estudiante con esta matrícula.',
      });
    }

    const estudiante = await repositorio.estudiantes.crear(datos);
    res.status(201).json(estudiante);
  };

  const editarEstudiante = async (req: Request, res: Response): Promise<void> => {
    const id = normalizarTexto(req.params.id);
    if (!id || !esObjectIdValido(id)) {
      throw new ErrorNoEncontrado('No se encontró el estudiante que deseas editar.');
    }

    const existente = await repositorio.estudiantes.buscarPorId(id);
    if (!existente) {
      throw new ErrorNoEncontrado('No se encontró el estudiante que deseas editar.');
    }

    const validacion = validarEstudiante((req.body ?? {}) as DatosEstudiante);
    if (!validacion.valido) {
      throw new ErrorValidacion(validacion.errores);
    }

    const datos = validacion.valor;
    await verificarTutor(repositorio, datos.tutorId);

    if (await repositorio.estudiantes.existeMatricula(datos.matricula, existente.id)) {
      throw new ErrorValidacion({
        matricula: 'Ya existe otro estudiante con esta matrícula.',
      });
    }

    const actualizado = await repositorio.estudiantes.actualizar(existente.id, datos);
    if (!actualizado) {
      throw new ErrorNoEncontrado('No se encontró el estudiante que deseas editar.');
    }

    // Si ya hay seguimiento, el riesgo se actualiza por detrás con los nuevos datos.
    await recalcularAlertaEstudiante(repositorio, actualizado);

    res.status(200).json(actualizado);
  };

  const asignarTutor = async (req: Request, res: Response): Promise<void> => {
    const id = normalizarTexto(req.params.id);
    if (!id || !esObjectIdValido(id)) {
      throw new ErrorNoEncontrado('No se encontró el estudiante indicado.');
    }

    const estudiante = await repositorio.estudiantes.buscarPorId(id);
    if (!estudiante) {
      throw new ErrorNoEncontrado('No se encontró el estudiante indicado.');
    }

    const tutorId = normalizarTexto((req.body as { tutorId?: unknown } | undefined)?.tutorId);
    if (!tutorId) {
      throw new ErrorValidacion({ tutorId: 'Selecciona un tutor para el estudiante.' });
    }

    await verificarTutor(repositorio, tutorId);

    const actualizado = await repositorio.estudiantes.actualizarTutor(estudiante.id, tutorId);
    if (!actualizado) {
      throw new ErrorNoEncontrado('No se encontró el estudiante indicado.');
    }

    res.status(200).json(actualizado);
  };

  const obtenerAnalitica = async (_req: Request, res: Response): Promise<void> => {
    const [estudiantes, alertas, historial, tutores] = await Promise.all([
      repositorio.estudiantes.listar(),
      repositorio.alertas.listar(),
      repositorio.historial.listar(),
      repositorio.usuarios.listarTutores(),
    ]);

    res.status(200).json(calcularAnalitica(estudiantes, alertas, historial, tutores));
  };

  const obtenerTutores = async (_req: Request, res: Response): Promise<void> => {
    const tutores = await repositorio.usuarios.listarTutores();
    res.status(200).json([...tutores].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
  };

  return {
    listarEstudiantes,
    registrarEstudiante,
    editarEstudiante,
    asignarTutor,
    obtenerAnalitica,
    obtenerTutores,
  };
}
