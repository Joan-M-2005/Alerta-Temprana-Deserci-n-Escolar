import type { AlertaRiesgo } from '../../../domain/entities/alertaRiesgo';
import type {
  AnaliticaBachillerato,
  AnaliticaCohorte,
  AnaliticaCuatrimestre,
} from '../../dto';
import type { DependenciasAplicacion } from '../../dependencies';
import { exigirSesion } from '../comun/sesion';

const redondear = (valor: number, decimales = 1): number => {
  const factor = 10 ** decimales;
  return Math.round(valor * factor) / factor;
};

const promedio = (valores: number[]): number =>
  valores.length === 0 ? 0 : valores.reduce((suma, valor) => suma + valor, 0) / valores.length;

/** Última alerta por estudiante para no duplicar métricas. */
function ultimaAlertaPorEstudiante(alertas: AlertaRiesgo[]): Map<string, AlertaRiesgo> {
  const mapa = new Map<string, AlertaRiesgo>();
  for (const alerta of alertas) {
    const previa = mapa.get(alerta.estudianteId);
    if (!previa || alerta.fechaGeneracion > previa.fechaGeneracion) {
      mapa.set(alerta.estudianteId, alerta);
    }
  }
  return mapa;
}

/**
 * Analítica agregada para el coordinador: retención por cuatrimestre,
 * comparativa por bachillerato y tasa de atención de alertas.
 * No expone datos individuales de riesgo.
 */
export function crearObtenerAnaliticaCohorte(deps: DependenciasAplicacion) {
  return async (): Promise<AnaliticaCohorte> => {
    await exigirSesion(deps, ['coordinador']);

    const [estudiantes, alertas, historial, tutores] = await Promise.all([
      deps.estudiantes.listar(),
      deps.alertas.listar(),
      deps.historial.listar(),
      deps.usuarios.listarTutores(),
    ]);

    const alertasPorEstudiante = ultimaAlertaPorEstudiante(alertas);
    const todasLasAlertas = Array.from(alertasPorEstudiante.values());

    const cuatrimestres = Array.from(
      new Set(estudiantes.map((estudiante) => estudiante.cuatrimestreIngreso)),
    ).sort((a, b) => a - b);

    const porCuatrimestre: AnaliticaCuatrimestre[] = cuatrimestres.map((cuatrimestre) => {
      const delCuatrimestre = estudiantes.filter(
        (estudiante) => estudiante.cuatrimestreIngreso === cuatrimestre,
      );
      const ids = new Set(delCuatrimestre.map((estudiante) => estudiante.id));
      const alertasCuatrimestre = todasLasAlertas.filter((alerta) =>
        ids.has(alerta.estudianteId),
      );

      const pendientes = alertasCuatrimestre.filter((a) => a.estado === 'pendiente').length;
      const enSeguimiento = alertasCuatrimestre.filter(
        (a) => a.estado === 'en_seguimiento',
      ).length;
      const atendidas = alertasCuatrimestre.filter((a) => a.estado === 'atendida').length;

      const desercionHistorica = promedio(
        historial
          .filter((registro) => registro.cuatrimestre === cuatrimestre)
          .map((registro) => registro.tasaDesercionHistorica),
      );

      return {
        cuatrimestre,
        totalEstudiantes: delCuatrimestre.length,
        estudiantesConAlerta: alertasCuatrimestre.length,
        estudiantesRiesgoAlto: alertasCuatrimestre.filter((a) => a.nivelRiesgo === 'alto').length,
        estudiantesRiesgoMedio: alertasCuatrimestre.filter((a) => a.nivelRiesgo === 'medio')
          .length,
        promedioPuntajeRiesgo: redondear(
          promedio(alertasCuatrimestre.map((alerta) => alerta.puntajeRiesgo)),
        ),
        alertasPendientes: pendientes,
        alertasEnSeguimiento: enSeguimiento,
        alertasAtendidas: atendidas,
        tasaAtencion: redondear(
          alertasCuatrimestre.length === 0
            ? 0
            : (atendidas / alertasCuatrimestre.length) * 100,
        ),
        tasaRetencionEstimada: redondear(100 - desercionHistorica),
        tasaDesercionHistoricaPromedio: redondear(desercionHistorica, 2),
      };
    });

    const bachilleratos = Array.from(
      new Set(estudiantes.map((estudiante) => estudiante.bachilleratoProcedencia)),
    ).sort((a, b) => a.localeCompare(b, 'es'));

    const porBachillerato: AnaliticaBachillerato[] = bachilleratos.map((bachillerato) => {
      const delBachillerato = estudiantes.filter(
        (estudiante) =>
          estudiante.bachilleratoProcedencia.trim().toLowerCase() ===
          bachillerato.trim().toLowerCase(),
      );
      const ids = new Set(delBachillerato.map((estudiante) => estudiante.id));
      const alertasBachillerato = todasLasAlertas.filter((alerta) =>
        ids.has(alerta.estudianteId),
      );

      const desercionHistorica = promedio(
        historial
          .filter(
            (registro) =>
              registro.bachilleratoProcedencia.trim().toLowerCase() ===
              bachillerato.trim().toLowerCase(),
          )
          .map((registro) => registro.tasaDesercionHistorica),
      );

      return {
        bachillerato,
        totalEstudiantes: delBachillerato.length,
        estudiantesConAlerta: alertasBachillerato.length,
        promedioPuntajeRiesgo: redondear(
          promedio(alertasBachillerato.map((alerta) => alerta.puntajeRiesgo)),
        ),
        tasaRetencionEstimada: redondear(100 - desercionHistorica),
        tasaDesercionHistoricaPromedio: redondear(desercionHistorica, 2),
      };
    });

    const pendientes = todasLasAlertas.filter((a) => a.estado === 'pendiente').length;
    const enSeguimiento = todasLasAlertas.filter(
      (a) => a.estado === 'en_seguimiento',
    ).length;
    const atendidas = todasLasAlertas.filter((a) => a.estado === 'atendida').length;

    return {
      generadoEn: deps.ahora(),
      totalEstudiantes: estudiantes.length,
      totalAlertas: todasLasAlertas.length,
      alertasPendientes: pendientes,
      alertasEnSeguimiento: enSeguimiento,
      alertasAtendidas: atendidas,
      tasaAtencionGlobal: redondear(
        todasLasAlertas.length === 0 ? 0 : (atendidas / todasLasAlertas.length) * 100,
      ),
      totalTutores: tutores.length,
      generacionesHistoricas: Array.from(
        new Set(historial.map((registro) => registro.generacion)),
      ).sort((a, b) => a - b),
      porCuatrimestre,
      porBachillerato,
    };
  };
}
