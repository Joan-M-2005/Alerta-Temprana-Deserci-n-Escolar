import type { EstadoAlerta, NivelRiesgo, RolUsuario } from '../../infrastructure/composition';

/** Redondea y presenta números con coma decimal (formato es-MX). */
export function formatoNumero(valor: number, decimales = 1): string {
  if (!Number.isFinite(valor)) return '0';
  const redondeado = Math.round(valor * 10 ** decimales) / 10 ** decimales;
  return redondeado.toLocaleString('es-MX', {
    maximumFractionDigits: decimales,
  });
}

export function formatoPorcentaje(valor: number, decimales = 1): string {
  return `${formatoNumero(valor, decimales)}%`;
}

const formateadorFecha = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatoFecha(iso: string | null | undefined): string {
  if (!iso) return 'Sin registro';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return 'Fecha no disponible';
  return formateadorFecha.format(fecha);
}

export const etiquetaNivel: Record<NivelRiesgo, string> = {
  alto: 'Riesgo alto',
  medio: 'Riesgo medio',
  bajo: 'Riesgo bajo',
};

export const etiquetaEstado: Record<EstadoAlerta, string> = {
  pendiente: 'Pendiente',
  en_seguimiento: 'En seguimiento',
  atendida: 'Atendida',
};

export const etiquetaRol: Record<RolUsuario, string> = {
  tutor: 'Tutor académico',
  docente: 'Docente',
  coordinador: 'Coordinador',
};

export const rutaPorRol: Record<RolUsuario, string> = {
  tutor: '/tutor',
  docente: '/docente',
  coordinador: '/coordinador',
};

/** "1.º cuatrimestre", "2.º cuatrimestre", ... */
export function ordinalCuatrimestre(cuatrimestre: number): string {
  return `${cuatrimestre}.º cuatrimestre`;
}
