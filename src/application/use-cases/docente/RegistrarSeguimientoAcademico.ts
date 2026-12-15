import type { ResultadoRegistroSeguimiento } from '../../dto';
import type { DependenciasAplicacion } from '../../dependencies';
import { ErrorNoEncontrado, ErrorValidacion } from '../../../domain/errors';
import {
  validarSeguimiento,
  type DatosSeguimiento,
} from '../../../domain/rules/validaciones';
import { recalcularAlertaEstudiante } from '../comun/alertas';
import { exigirSesion } from '../comun/sesion';

/**
 * Guarda asistencia, parciales reprobados y entregas del docente.
 *
 * IMPORTANTE (regla ética): el riesgo se recalcula por detrás, pero la
 * respuesta contiene únicamente la confirmación del guardado. Nunca se
 * devuelven puntajes, niveles, factores ni alertas al docente.
 */
export function crearRegistrarSeguimientoAcademico(deps: DependenciasAplicacion) {
  return async (datos: DatosSeguimiento): Promise<ResultadoRegistroSeguimiento> => {
    await exigirSesion(deps, ['docente']);

    const validacion = validarSeguimiento(datos);
    if (!validacion.valido) {
      throw new ErrorValidacion(validacion.errores);
    }

    const entrada = validacion.valor;
    const estudiante = await deps.estudiantes.buscarPorId(entrada.estudianteId);
    if (!estudiante) {
      throw new ErrorNoEncontrado(
        'No se encontró el estudiante indicado. Verifica la matrícula o recarga la lista.',
      );
    }

    const fecha = deps.ahora();
    const seguimiento = await deps.seguimientos.guardar({
      id: deps.generarId('seguimiento'),
      estudianteId: estudiante.id,
      porcentajeAsistencia: entrada.porcentajeAsistencia,
      parcialesReprobados: entrada.parcialesReprobados,
      semanasSinEntregasConsecutivas: entrada.semanasSinEntregasConsecutivas,
      entregasTotalesPorcentaje: entrada.entregasTotalesPorcentaje,
      ultimaActualizacion: fecha,
    });

    // Actualización de riesgo interna: el resultado NO se expone al docente.
    await recalcularAlertaEstudiante(deps, estudiante);

    return {
      seguimientoId: seguimiento.id,
      estudianteId: seguimiento.estudianteId,
      mensaje: 'Seguimiento académico guardado correctamente.',
      actualizadoEn: seguimiento.ultimaActualizacion,
    };
  };
}
