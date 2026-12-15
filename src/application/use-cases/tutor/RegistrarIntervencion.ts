import type { IntervencionTutoria } from '../../../domain/entities/intervencionTutoria';
import { ErrorNoEncontrado, ErrorValidacion } from '../../../domain/errors';
import {
  validarIntervencion,
  type DatosIntervencion,
} from '../../../domain/rules/validaciones';
import type { DependenciasAplicacion } from '../../dependencies';
import { exigirSesion, exigirTutorado } from '../comun/sesion';

/**
 * Registra un apoyo del tutor y mueve la alerta a "en_seguimiento".
 * El tutorId se toma de la sesión, nunca del formulario.
 */
export function crearRegistrarIntervencion(deps: DependenciasAplicacion) {
  return async (datos: DatosIntervencion): Promise<IntervencionTutoria> => {
    const tutor = await exigirSesion(deps, ['tutor']);

    const validacion = validarIntervencion(datos);
    if (!validacion.valido) {
      throw new ErrorValidacion(validacion.errores);
    }

    const entrada = validacion.valor;
    await exigirTutorado(deps, tutor, entrada.estudianteId);

    const alerta = await deps.alertas.buscarPorId(entrada.alertaId);
    if (!alerta || alerta.estudianteId !== entrada.estudianteId) {
      throw new ErrorNoEncontrado(
        'No se encontró la alerta indicada para este estudiante.',
      );
    }

    const intervencion = await deps.intervenciones.crear({
      id: deps.generarId('intervencion'),
      alertaId: alerta.id,
      estudianteId: entrada.estudianteId,
      tutorId: tutor.id,
      tipoApoyo: entrada.tipoApoyo,
      acuerdos: entrada.acuerdos,
      fechaRegistro: deps.ahora(),
    });

    const nuevoEstado = entrada.marcarAtendida
      ? 'atendida'
      : alerta.estado === 'pendiente'
        ? 'en_seguimiento'
        : alerta.estado;

    if (nuevoEstado !== alerta.estado) {
      await deps.alertas.actualizar({ ...alerta, estado: nuevoEstado });
    }

    return intervencion;
  };
}
