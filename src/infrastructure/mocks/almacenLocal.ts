import {
  crearEstadoInicial,
  VERSION_DATOS_MOCK,
  type EstadoMock,
} from './datosIniciales';

const CLAVE_DB = 'satu:datos:v1';
const CLAVE_SESION = 'satu:sesion:v1';

let cacheEstado: EstadoMock | null = null;
let cacheSesion: string | null | undefined = undefined;

const hayLocalStorage = (): boolean => {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
};

const clonarInicial = (): EstadoMock => crearEstadoInicial();

function persistir(estado: EstadoMock): void {
  if (!hayLocalStorage()) return;
  try {
    window.localStorage.setItem(CLAVE_DB, JSON.stringify(estado));
  } catch {
    // Si el navegador bloquea localStorage, se conserva el estado en memoria.
  }
}

function cargarDesdeStorage(): EstadoMock {
  if (!hayLocalStorage()) return clonarInicial();

  try {
    const crudo = window.localStorage.getItem(CLAVE_DB);
    if (!crudo) {
      const inicial = clonarInicial();
      persistir(inicial);
      return inicial;
    }

    const parseado = JSON.parse(crudo) as Partial<EstadoMock>;
    const valido =
      parseado &&
      parseado.version === VERSION_DATOS_MOCK &&
      Array.isArray(parseado.usuarios) &&
      parseado.usuarios.length > 0 &&
      Array.isArray(parseado.estudiantes) &&
      Array.isArray(parseado.seguimientos) &&
      Array.isArray(parseado.alertas) &&
      Array.isArray(parseado.intervenciones) &&
      Array.isArray(parseado.historial) &&
      parseado.historial.length > 0;

    if (!valido) {
      const inicial = clonarInicial();
      persistir(inicial);
      return inicial;
    }

    return parseado as EstadoMock;
  } catch {
    const inicial = clonarInicial();
    persistir(inicial);
    return inicial;
  }
}

/** Estado en memoria sincronizado con localStorage. */
export function obtenerEstado(): EstadoMock {
  if (!cacheEstado) cacheEstado = cargarDesdeStorage();
  return cacheEstado;
}

export function guardarEstado(estado: EstadoMock): void {
  cacheEstado = estado;
  persistir(estado);
}

/** Borra datos y sesión para volver a la semilla de demostración. */
export function reiniciarEstado(): EstadoMock {
  cacheEstado = clonarInicial();
  cacheSesion = null;
  if (hayLocalStorage()) {
    try {
      window.localStorage.setItem(CLAVE_DB, JSON.stringify(cacheEstado));
      window.localStorage.removeItem(CLAVE_SESION);
    } catch {
      // Sin persistencia disponible; el estado en memoria sigue funcionando.
    }
  }
  return cacheEstado;
}

function leerSesionDeStorage(): string | null {
  if (!hayLocalStorage()) return null;
  try {
    const crudo = window.localStorage.getItem(CLAVE_SESION);
    if (!crudo) return null;
    const parseado = JSON.parse(crudo) as { usuarioId?: string };
    return typeof parseado.usuarioId === 'string' ? parseado.usuarioId : null;
  } catch {
    return null;
  }
}

export function leerSesionId(): string | null {
  if (cacheSesion === undefined) cacheSesion = leerSesionDeStorage();
  return cacheSesion;
}

export function guardarSesionId(usuarioId: string): void {
  cacheSesion = usuarioId;
  if (!hayLocalStorage()) return;
  try {
    window.localStorage.setItem(CLAVE_SESION, JSON.stringify({ usuarioId }));
  } catch {
    // Sin persistencia disponible.
  }
}

export function limpiarSesionId(): void {
  cacheSesion = null;
  if (!hayLocalStorage()) return;
  try {
    window.localStorage.removeItem(CLAVE_SESION);
  } catch {
    // Sin persistencia disponible.
  }
}

/** Pausa simulada de 300 a 500 ms para mostrar cargadores realistas. */
export function pausaSimulada(minimo = 300, maximo = 500): Promise<void> {
  const duracion = minimo + Math.random() * (maximo - minimo);
  return new Promise((resolver) => {
    setTimeout(resolver, Math.round(duracion));
  });
}

/** Identificador único con prefijo legible. */
export function generarId(prefijo: string): string {
  const sufijo =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefijo}-${sufijo}`;
}

export function ahoraIso(): string {
  return new Date().toISOString();
}
