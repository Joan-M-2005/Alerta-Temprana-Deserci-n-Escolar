import type { Request, Response } from 'express';
import type { EstudianteDocenteVista } from '../../../src/application/dto';
import { ErrorNoEncontrado, ErrorValidacion } from '../../../src/domain/errors';
import {
  validarSeguimiento,
  type DatosSeguimiento,
} from '../../../src/domain/rules/validaciones';
import { esObjectIdValido } from '../db/index.js';
import { fechaAhoraIso, recalcularAlertaEstudiante } from './comun.js';
import type { RepositorioSistema } from './repositorio.js';

export function crearDocenteController(repositorio: RepositorioSistema) {
  const obtenerEstudiantes = async (_req: Request, res: Response): Promise<void> => {
    const estudiantes = await repositorio.estudiantes.listar();
    const seguimientos = await repositorio.seguimientos.listarPorEstudiantes(
      estudiantes.map((estudiante) => estudiante.id),
    );

    const ultimoPorEstudiante = new Map<string, (typeof seguimientos)[number]>();
    for (const seguimiento of seguimientos) {
      if (!ultimoPorEstudiante.has(seguimiento.estudianteId)) {
        ultimoPorEstudiante.set(seguimiento.estudianteId, seguimiento);
      }
    }

    const vistas: EstudianteDocenteVista[] = [...estudiantes]
      .sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto, 'es'))
      .map((estudiante) => ({
        estudiante,
        seguimiento: ultimoPorEstudiante.get(estudiante.id) ?? null,
      }));

    // Restricción ética: esta respuesta nunca incluye riesgo, alertas ni factores.
    res.status(200).json(vistas);
  };

  const registrarSeguimiento = async (req: Request, res: Response): Promise<void> => {
    const validacion = validarSeguimiento((req.body ?? {}) as DatosSeguimiento);
    if (!validacion.valido) {
      throw new ErrorValidacion(validacion.errores);
    }

    const datos = validacion.valor;

    if (!esObjectIdValido(datos.estudianteId)) {
      throw new ErrorNoEncontrado(
        'No se encontró el estudiante indicado. Verifica la matrícula o recarga la lista.',
      );
    }

    const estudiante = await repositorio.estudiantes.buscarPorId(datos.estudianteId);
    if (!estudiante) {
      throw new ErrorNoEncontrado(
        'No se encontró el estudiante indicado. Verifica la matrícula o recarga la lista.',
      );
    }

    const seguimiento = await repositorio.seguimientos.guardar({
      estudianteId: estudiante.id,
      porcentajeAsistencia: datos.porcentajeAsistencia,
      parcialesReprobados: datos.parcialesReprobados,
      semanasSinEntregasConsecutivas: datos.semanasSinEntregasConsecutivas,
      entregasTotalesPorcentaje: datos.entregasTotalesPorcentaje,
      ultimaActualizacion: fechaAhoraIso(),
    });

    // Actualización de riesgo interna: el resultado NO se expone al docente.
    await recalcularAlertaEstudiante(repositorio, estudiante);

    res.status(201).json({
      seguimientoId: seguimiento.id,
      estudianteId: seguimiento.estudianteId,
      mensaje: 'Seguimiento académico guardado correctamente.',
      actualizadoEn: seguimiento.ultimaActualizacion,
    });
  };

  return { obtenerEstudiantes, registrarSeguimiento };
}
