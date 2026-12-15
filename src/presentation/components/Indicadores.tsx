import type { EstadoAlerta, NivelRiesgo } from '../../infrastructure/composition';
import { etiquetaEstado, etiquetaNivel, formatoNumero } from '../utils/formato';

export function ChipNivel({ nivel }: { nivel: NivelRiesgo }) {
  return (
    <span className={`chip chip-nivel chip-nivel-${nivel}`}>{etiquetaNivel[nivel]}</span>
  );
}

export function ChipEstado({ estado }: { estado: EstadoAlerta }) {
  return (
    <span className={`chip chip-estado chip-estado-${estado}`}>
      {etiquetaEstado[estado]}
    </span>
  );
}

interface BarraProps {
  etiqueta: string;
  valor: number;
  /** Valor máximo de la escala (porcentajes: 100). */
  maximo?: number;
  /** Texto a la derecha; por defecto el porcentaje. */
  detalle?: string;
  /** Resalta la barra (cuatrimestres 1-3, nivel alto, etc.). */
  destacada?: boolean;
}

export function Barra({ etiqueta, valor, maximo = 100, detalle, destacada }: BarraProps) {
  const seguro = Number.isFinite(valor) ? valor : 0;
  const ancho = maximo > 0 ? Math.max(0, Math.min(100, (seguro / maximo) * 100)) : 0;
  return (
    <div className={`barra${destacada ? ' barra-destacada' : ''}`}>
      <div className="barra-texto">
        <span>{etiqueta}</span>
        <strong>{detalle ?? `${formatoNumero(seguro)}%`}</strong>
      </div>
      <div className="barra-pista">
        <div className="barra-relleno" style={{ width: `${ancho}%` }} />
      </div>
    </div>
  );
}

export function TarjetaMetrica({
  etiqueta,
  valor,
  detalle,
}: {
  etiqueta: string;
  valor: string | number;
  detalle?: string;
}) {
  return (
    <div className="tarjeta-metrica">
      <span className="tarjeta-metrica-etiqueta">{etiqueta}</span>
      <strong className="tarjeta-metrica-valor">{valor}</strong>
      {detalle ? <span className="tarjeta-metrica-detalle">{detalle}</span> : null}
    </div>
  );
}
