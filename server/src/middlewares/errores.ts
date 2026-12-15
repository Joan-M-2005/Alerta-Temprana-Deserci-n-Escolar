import type {
  ErrorRequestHandler,
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from 'express';
import {
  ErrorAplicacion,
  ErrorNoEncontrado,
  ErrorValidacion,
} from '../../../src/domain/errors';

/** Envuelve controladores async para que Express reciba los errores. */
export function asyncHandler(
  manejador: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(manejador(req, res, next)).catch(next);
  };
}

/** Ruta no registrada: responde con el formato de error del contrato. */
export const rutaNoEncontrada: RequestHandler = (_req, _res, next) => {
  next(new ErrorNoEncontrado('La ruta solicitada no existe en el servidor.'));
};

interface ErrorConCampos {
  name?: string;
  code?: number | string;
  keyPattern?: Record<string, unknown>;
  keyValue?: Record<string, unknown>;
  errors?: Record<string, { message?: string }>;
  status?: number;
  body?: unknown;
}

function erroresDeDuplicado(error: ErrorConCampos): Record<string, string> {
  const campos = Object.keys(error.keyPattern ?? error.keyValue ?? {});
  if (campos.includes('matricula')) {
    return { matricula: 'Ya existe un estudiante con esta matrícula.' };
  }
  if (campos.includes('correo')) {
    return { correo: 'Ya existe una cuenta con este correo electrónico.' };
  }
  return { registro: 'Ya existe un registro con estos datos.' };
}

/**
 * Manejo uniforme de errores con el formato { codigo, mensaje, errores? }.
 * Nunca expone detalles técnicos ni secretos al cliente.
 */
export const manejadorErrores: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ErrorValidacion) {
    res.status(422).json({
      codigo: error.codigo,
      mensaje: error.mensaje,
      errores: error.errores,
    });
    return;
  }

  if (error instanceof ErrorAplicacion) {
    res.status(error.estadoHttp).json({
      codigo: error.codigo,
      mensaje: error.mensaje,
    });
    return;
  }

  const tecnico = error as ErrorConCampos;

  if (tecnico?.name === 'ValidationError' && tecnico.errors) {
    const errores: Record<string, string> = {};
    for (const [campo, detalle] of Object.entries(tecnico.errors)) {
      errores[campo] = detalle?.message ?? 'El valor no es válido.';
    }
    res.status(422).json({
      codigo: 'DATOS_INVALIDOS',
      mensaje: 'Revisa los datos: hay campos con errores.',
      errores,
    });
    return;
  }

  if (tecnico?.code === 11000) {
    res.status(422).json({
      codigo: 'DATOS_INVALIDOS',
      mensaje: 'Revisa los datos: hay campos con errores.',
      errores: erroresDeDuplicado(tecnico),
    });
    return;
  }

  if (tecnico?.name === 'CastError') {
    res.status(404).json({
      codigo: 'NO_ENCONTRADO',
      mensaje: 'No se encontró la información solicitada.',
    });
    return;
  }

  if (tecnico instanceof SyntaxError || tecnico?.name === 'SyntaxError') {
    res.status(422).json({
      codigo: 'DATOS_INVALIDOS',
      mensaje: 'Revisa los datos: hay campos con errores.',
      errores: { cuerpo: 'El cuerpo de la solicitud no es un JSON válido.' },
    });
    return;
  }

  console.error('❌ Error interno no controlado:', error);
  res.status(500).json({
    codigo: 'ERROR_INTERNO',
    mensaje: 'Ocurrió un error interno en el servidor. Intenta de nuevo más tarde.',
  });
};
