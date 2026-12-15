import type { ReactNode } from 'react';

/** Indicador de carga a pantalla completa para rutas protegidas. */
export function PantallaCargando({ mensaje = 'Cargando información…' }: { mensaje?: string }) {
  return (
    <div className="pantalla-cargando">
      <div className="spinner" aria-hidden="true" />
      <p>{mensaje}</p>
    </div>
  );
}

export function Cargando({ mensaje = 'Cargando información…' }: { mensaje?: string }) {
  return (
    <div className="estado" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p>{mensaje}</p>
    </div>
  );
}

export function MensajeVacio({
  titulo = 'Sin registros por mostrar',
  mensaje,
  icono = '○',
}: {
  titulo?: string;
  mensaje?: string;
  icono?: string;
}) {
  return (
    <div className="estado">
      <div className="estado-icono" aria-hidden="true">
        {icono}
      </div>
      <strong>{titulo}</strong>
      {mensaje ? <p>{mensaje}</p> : null}
    </div>
  );
}

export function MensajeError({
  mensaje,
  onReintentar,
}: {
  mensaje: string;
  onReintentar?: () => void;
}) {
  return (
    <div className="estado estado-error" role="alert">
      <div className="estado-icono" aria-hidden="true">
        !
      </div>
      <strong>No fue posible cargar la información</strong>
      <p>{mensaje}</p>
      {onReintentar ? (
        <button type="button" className="boton boton-primario" onClick={onReintentar}>
          Reintentar
        </button>
      ) : null}
    </div>
  );
}

export function AvisoExito({ mensaje }: { mensaje: string }) {
  return (
    <div className="aviso aviso-exito" role="status">
      <span aria-hidden="true">✓</span> {mensaje}
    </div>
  );
}

export function AvisoError({ mensaje }: { mensaje: string }) {
  return (
    <div className="aviso aviso-error" role="alert">
      <span aria-hidden="true">!</span> {mensaje}
    </div>
  );
}

export function AvisoInfo({ children }: { children: ReactNode }) {
  return <div className="aviso aviso-info">{children}</div>;
}
