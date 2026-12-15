import type { AccionesSistema } from '../../application/ports/acciones';
import type {
  AlertaTutorVista,
  AnaliticaCohorte,
  DetalleRiesgoEstudiante,
  EstudianteDocenteVista,
  ResultadoRegistroSeguimiento,
} from '../../application/dto';
import type { Estudiante } from '../../domain/entities/estudiante';
import type { IntervencionTutoria } from '../../domain/entities/intervencionTutoria';
import type { Usuario } from '../../domain/entities/usuario';
import {
  ErrorAplicacion,
  ErrorNoAutenticado,
  ErrorNoEncontrado,
  ErrorNoPermitido,
  ErrorValidacion,
  type CodigoError,
} from '../../domain/errors';
import type {
  DatosEstudiante,
  DatosIntervencion,
  DatosLogin,
  DatosSeguimiento,
} from '../../domain/rules/validaciones';

const CLAVE_TOKEN = 'satu:token:v1';

interface RespuestaError {
  codigo?: CodigoError;
  mensaje?: string;
  errores?: Record<string, string>;
}

interface RespuestaLogin {
  token: string;
  usuario: Usuario;
}

// Almacenamiento del token en sessionStorage (se borra al cerrar la pestaña).
let tokenEnMemoria: string | null | undefined;

function haySessionStorage(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.sessionStorage);
  } catch {
    return false;
  }
}

export function leerToken(): string | null {
  if (tokenEnMemoria !== undefined) return tokenEnMemoria;

  if (!haySessionStorage()) {
    tokenEnMemoria = null;
    return null;
  }

  try {
    tokenEnMemoria = window.sessionStorage.getItem(CLAVE_TOKEN);
    return tokenEnMemoria;
  } catch {
    tokenEnMemoria = null;
    return null;
  }
}

export function guardarToken(token: string): void {
  tokenEnMemoria = token;
  if (!haySessionStorage()) return;
  try {
    window.sessionStorage.setItem(CLAVE_TOKEN, token);
  } catch {
    // Si el navegador bloquea el storage, se conserva el token en memoria.
  }
}

export function limpiarToken(): void {
  tokenEnMemoria = null;
  if (!haySessionStorage()) return;
  try {
    window.sessionStorage.removeItem(CLAVE_TOKEN);
  } catch {
    // Sin persistencia disponible.
  }
}

function traducirError(estado: number, cuerpo: RespuestaError | null): ErrorAplicacion {
  const codigo = cuerpo?.codigo;
  const mensaje = cuerpo?.mensaje;

  if (codigo === 'DATOS_INVALIDOS') {
    const errores = cuerpo?.errores ?? {};
    return new ErrorValidacion(
      Object.keys(errores).length > 0
        ? errores
        : { cuerpo: mensaje ?? 'Revisa los datos enviados.' },
    );
  }

  if (codigo === 'NO_AUTENTICADO' || estado === 401) {
    return new ErrorNoAutenticado(mensaje ?? 'Debes iniciar sesión para continuar.');
  }

  if (codigo === 'NO_PERMITIDO' || estado === 403) {
    return new ErrorNoPermitido(
      mensaje ?? 'No tienes permiso para realizar esta acción con el rol actual.',
    );
  }

  if (codigo === 'NO_ENCONTRADO' || estado === 404) {
    return new ErrorNoEncontrado(mensaje ?? 'No se encontró la información solicitada.');
  }

  return new ErrorAplicacion(
    codigo ?? 'ERROR_INTERNO',
    mensaje ?? 'Ocurrió un error inesperado al comunicarse con el servidor.',
    estado || 500,
  );
}

/**
 * Cliente HTTP del sistema.
 *
 * Envía el JWT en `Authorization: Bearer <token>` y traduce las respuestas de
 * error del servidor a las mismas clases de error que usa el resto de la app.
 */
export function crearAccionesApi(baseUrl: string): AccionesSistema {
  const raiz = baseUrl.replace(/\/+$/, '');

  async function solicitar<T>(
    ruta: string,
    opciones: { metodo?: string; cuerpo?: unknown; autenticado?: boolean } = {},
  ): Promise<T> {
    const { metodo = 'GET', cuerpo, autenticado = true } = opciones;
    const token = leerToken();

    if (autenticado && !token) {
      throw new ErrorNoAutenticado('Debes iniciar sesión para continuar.');
    }

    const encabezados: Record<string, string> = { Accept: 'application/json' };
    if (cuerpo !== undefined) encabezados['Content-Type'] = 'application/json';
    if (token) encabezados.Authorization = `Bearer ${token}`;

    let respuesta: Response;
    try {
      respuesta = await fetch(`${raiz}${ruta}`, {
        method: metodo,
        headers: encabezados,
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      });
    } catch {
      throw new ErrorAplicacion(
        'ERROR_INTERNO',
        'No se pudo conectar con el servidor. Verifica que esté en línea e intenta de nuevo.',
        500,
      );
    }

    if (respuesta.status === 204) return undefined as T;

    const tipoContenido = respuesta.headers.get('content-type') ?? '';
    const esJson = tipoContenido.includes('application/json');
    const datos = esJson ? ((await respuesta.json().catch(() => null)) as unknown) : null;

    if (!respuesta.ok) {
      if (respuesta.status === 401) limpiarToken();
      throw traducirError(respuesta.status, (datos ?? null) as RespuestaError | null);
    }

    return datos as T;
  }

  return {
    modo: 'api',

    acceso: {
      async login(datos: DatosLogin): Promise<Usuario> {
        const resultado = await solicitar<RespuestaLogin>('/auth/login', {
          metodo: 'POST',
          cuerpo: datos,
          autenticado: false,
        });
        guardarToken(resultado.token);
        return resultado.usuario;
      },

      async cerrarSesion(): Promise<void> {
        try {
          if (leerToken()) {
            await solicitar<void>('/auth/logout', { metodo: 'POST' });
          }
        } catch {
          // El cierre de sesión es idempotente: siempre se limpia el token local.
        } finally {
          limpiarToken();
        }
      },

      async obtenerSesionActual(): Promise<Usuario | null> {
        if (!leerToken()) return null;
        try {
          const resultado = await solicitar<{ usuario: Usuario }>('/auth/sesion');
          return resultado.usuario;
        } catch (error) {
          if (error instanceof ErrorNoAutenticado) {
            limpiarToken();
            return null;
          }
          throw error;
        }
      },
    },

    tutor: {
      obtenerAlertas(): Promise<AlertaTutorVista[]> {
        return solicitar<AlertaTutorVista[]>('/tutor/alertas');
      },

      obtenerDetalleRiesgo(estudianteId: string): Promise<DetalleRiesgoEstudiante> {
        return solicitar<DetalleRiesgoEstudiante>(
          `/tutor/estudiantes/${encodeURIComponent(estudianteId)}/riesgo`,
        );
      },

      registrarIntervencion(datos: DatosIntervencion): Promise<IntervencionTutoria> {
        return solicitar<IntervencionTutoria>('/tutor/intervenciones', {
          metodo: 'POST',
          cuerpo: datos,
        });
      },

      obtenerIntervenciones(estudianteId: string): Promise<IntervencionTutoria[]> {
        return solicitar<IntervencionTutoria[]>(
          `/tutor/estudiantes/${encodeURIComponent(estudianteId)}/intervenciones`,
        );
      },
    },

    docente: {
      obtenerEstudiantes(): Promise<EstudianteDocenteVista[]> {
        return solicitar<EstudianteDocenteVista[]>('/docente/estudiantes');
      },

      registrarSeguimiento(datos: DatosSeguimiento): Promise<ResultadoRegistroSeguimiento> {
        return solicitar<ResultadoRegistroSeguimiento>('/docente/seguimientos', {
          metodo: 'POST',
          cuerpo: datos,
        });
      },
    },

    coordinador: {
      listarEstudiantes(): Promise<Estudiante[]> {
        return solicitar<Estudiante[]>('/coordinador/estudiantes');
      },

      registrarEstudiante(datos: DatosEstudiante): Promise<Estudiante> {
        return solicitar<Estudiante>('/coordinador/estudiantes', {
          metodo: 'POST',
          cuerpo: datos,
        });
      },

      editarEstudiante(id: string, datos: DatosEstudiante): Promise<Estudiante> {
        return solicitar<Estudiante>(`/coordinador/estudiantes/${encodeURIComponent(id)}`, {
          metodo: 'PUT',
          cuerpo: datos,
        });
      },

      asignarTutor(estudianteId: string, tutorId: string): Promise<Estudiante> {
        return solicitar<Estudiante>(
          `/coordinador/estudiantes/${encodeURIComponent(estudianteId)}/tutor`,
          { metodo: 'PATCH', cuerpo: { tutorId } },
        );
      },

      obtenerAnalitica(): Promise<AnaliticaCohorte> {
        return solicitar<AnaliticaCohorte>('/coordinador/analitica');
      },

      obtenerTutores(): Promise<Usuario[]> {
        return solicitar<Usuario[]>('/coordinador/tutores');
      },
    },
  };
}
