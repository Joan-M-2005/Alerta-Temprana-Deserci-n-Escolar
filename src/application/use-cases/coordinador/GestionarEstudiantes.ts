import type { Estudiante } from '../../../domain/entities/estudiante';
import type { Usuario } from '../../../domain/entities/usuario';
import { ErrorNoEncontrado, ErrorValidacion } from '../../../domain/errors';
import {
  normalizarTexto,
  validarEstudiante,
  type DatosEstudiante,
} from '../../../domain/rules/validaciones';
import type { DependenciasAplicacion } from '../../dependencies';
import { recalcularAlertaEstudiante } from '../comun/alertas';
import { exigirSesion } from '../comun/sesion';

async function verificarTutor(
  deps: DependenciasAplicacion,
  tutorId: string,
): Promise<Usuario> {
  const tutor = await deps.usuarios.buscarPorId(tutorId);
  if (!tutor || tutor.rol !== 'tutor') {
    throw new ErrorValidacion({
      tutorId: 'Selecciona un tutor existente de la institución.',
    });
  }
  return tutor;
}

/**
 * Gestión del catálogo de estudiantes por parte del coordinador:
 * listar, registrar, editar y asignar tutor.
 * No existe ninguna acción para dar de baja a un estudiante.
 */
export function crearGestionarEstudiantes(deps: DependenciasAplicacion) {
  const listar = async (): Promise<Estudiante[]> => {
    await exigirSesion(deps, ['coordinador']);
    const estudiantes = await deps.estudiantes.listar();
    return [...estudiantes].sort((a, b) =>
      a.nombreCompleto.localeCompare(b.nombreCompleto, 'es'),
    );
  };

  const registrar = async (datos: DatosEstudiante): Promise<Estudiante> => {
    await exigirSesion(deps, ['coordinador']);

    const validacion = validarEstudiante(datos);
    if (!validacion.valido) {
      throw new ErrorValidacion(validacion.errores);
    }

    const entrada = validacion.valor;
    await verificarTutor(deps, entrada.tutorId);

    if (await deps.estudiantes.existeMatricula(entrada.matricula)) {
      throw new ErrorValidacion({
        matricula: 'Ya existe un estudiante con esta matrícula.',
      });
    }

    return deps.estudiantes.crear({
      id: deps.generarId('estudiante'),
      matricula: entrada.matricula,
      nombreCompleto: entrada.nombreCompleto,
      cuatrimestreIngreso: entrada.cuatrimestreIngreso,
      semanaActual: entrada.semanaActual,
      bachilleratoProcedencia: entrada.bachilleratoProcedencia,
      distanciaCampusKm: entrada.distanciaCampusKm,
      tutorId: entrada.tutorId,
    });
  };

  const editar = async (id: string, datos: DatosEstudiante): Promise<Estudiante> => {
    await exigirSesion(deps, ['coordinador']);

    const estudianteId = normalizarTexto(id);
    const existente = await deps.estudiantes.buscarPorId(estudianteId);
    if (!existente) {
      throw new ErrorNoEncontrado('No se encontró el estudiante que deseas editar.');
    }

    const validacion = validarEstudiante(datos);
    if (!validacion.valido) {
      throw new ErrorValidacion(validacion.errores);
    }

    const entrada = validacion.valor;
    await verificarTutor(deps, entrada.tutorId);

    if (await deps.estudiantes.existeMatricula(entrada.matricula, existente.id)) {
      throw new ErrorValidacion({
        matricula: 'Ya existe otro estudiante con esta matrícula.',
      });
    }

    const actualizado = await deps.estudiantes.actualizar({
      ...existente,
      matricula: entrada.matricula,
      nombreCompleto: entrada.nombreCompleto,
      cuatrimestreIngreso: entrada.cuatrimestreIngreso,
      semanaActual: entrada.semanaActual,
      bachilleratoProcedencia: entrada.bachilleratoProcedencia,
      distanciaCampusKm: entrada.distanciaCampusKm,
      tutorId: entrada.tutorId,
    });

    // Si ya hay seguimiento, el riesgo se actualiza por detrás con los nuevos datos.
    await recalcularAlertaEstudiante(deps, actualizado);

    return actualizado;
  };

  const asignarTutor = async (
    estudianteId: string,
    tutorId: string,
  ): Promise<Estudiante> => {
    await exigirSesion(deps, ['coordinador']);

    const idEstudiante = normalizarTexto(estudianteId);
    const idTutor = normalizarTexto(tutorId);

    if (!idTutor) {
      throw new ErrorValidacion({ tutorId: 'Selecciona un tutor para el estudiante.' });
    }

    const estudiante = await deps.estudiantes.buscarPorId(idEstudiante);
    if (!estudiante) {
      throw new ErrorNoEncontrado('No se encontró el estudiante indicado.');
    }

    await verificarTutor(deps, idTutor);

    return deps.estudiantes.actualizar({ ...estudiante, tutorId: idTutor });
  };

  return { listar, registrar, editar, asignarTutor };
}
