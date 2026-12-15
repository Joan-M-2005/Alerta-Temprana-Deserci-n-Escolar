export type CodigoError =
  | 'DATOS_INVALIDOS'
  | 'NO_AUTENTICADO'
  | 'NO_PERMITIDO'
  | 'NO_ENCONTRADO'
  | 'ERROR_INTERNO';

/** Error base del sistema con un mensaje listo para mostrarse al usuario. */
export class ErrorAplicacion extends Error {
  readonly codigo: CodigoError;
  readonly estadoHttp: number;

  constructor(codigo: CodigoError, mensaje: string, estadoHttp = 400) {
    super(mensaje);
    this.name = 'ErrorAplicacion';
    this.codigo = codigo;
    this.estadoHttp = estadoHttp;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  /** Alias en español de `message`, listo para mostrar en pantalla. */
  get mensaje(): string {
    return this.message;
  }
}

/** Datos de formulario inválidos; incluye el detalle por campo. */
export class ErrorValidacion extends ErrorAplicacion {
  readonly errores: Record<string, string>;

  constructor(errores: Record<string, string>) {
    super('DATOS_INVALIDOS', 'Revisa los datos: hay campos con errores.', 422);
    this.name = 'ErrorValidacion';
    this.errores = errores;
  }
}

/** No hay sesión activa o las credenciales son incorrectas. */
export class ErrorNoAutenticado extends ErrorAplicacion {
  constructor(mensaje = 'Debes iniciar sesión para continuar.') {
    super('NO_AUTENTICADO', mensaje, 401);
    this.name = 'ErrorNoAutenticado';
  }
}

/** La sesión existe pero el rol no tiene permiso para la acción. */
export class ErrorNoPermitido extends ErrorAplicacion {
  constructor(
    mensaje = 'No tienes permiso para realizar esta acción con el rol actual.',
  ) {
    super('NO_PERMITIDO', mensaje, 403);
    this.name = 'ErrorNoPermitido';
  }
}

/** El registro solicitado no existe o no está dentro del alcance del usuario. */
export class ErrorNoEncontrado extends ErrorAplicacion {
  constructor(mensaje = 'No se encontró la información solicitada.') {
    super('NO_ENCONTRADO', mensaje, 404);
    this.name = 'ErrorNoEncontrado';
  }
}

export function esErrorAplicacion(error: unknown): error is ErrorAplicacion {
  return error instanceof ErrorAplicacion;
}

/** Devuelve siempre un texto claro y en español para mostrar en pantalla. */
export function mensajeError(error: unknown): string {
  if (error instanceof ErrorAplicacion) return error.mensaje;
  if (error instanceof Error && error.message) return error.message;
  return 'Ocurrió un error inesperado. Intenta de nuevo.';
}

/** Errores por campo listos para pintar debajo de cada input. */
export function erroresPorCampo(error: unknown): Record<string, string> {
  return error instanceof ErrorValidacion ? error.errores : {};
}
