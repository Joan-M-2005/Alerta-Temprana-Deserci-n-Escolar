import { useState } from 'react';
import {
  acciones,
  erroresPorCampo,
  mensajeError,
  TIPOS_APOYO,
  type AlertaTutorVista,
  type DetalleRiesgoEstudiante,
  type IntervencionTutoria,
  type TipoApoyo,
} from '../../infrastructure/composition';
import {
  AvisoError,
  AvisoExito,
  AvisoInfo,
  MensajeVacio,
} from './Estados';
import { Barra, ChipEstado, ChipNivel } from './Indicadores';
import {
  etiquetaEstado,
  formatoFecha,
  formatoNumero,
  ordinalCuatrimestre,
} from '../utils/formato';

type ClaveDesglose =
  | 'asistencia'
  | 'parciales'
  | 'semanasSinEntregas'
  | 'entregas'
  | 'cuatrimestre'
  | 'distancia'
  | 'historial';

const COMPONENTES_DESGLOSE: Array<{
  clave: ClaveDesglose;
  etiqueta: string;
  maximo: number;
}> = [
  { clave: 'asistencia', etiqueta: 'Asistencia', maximo: 50 },
  { clave: 'parciales', etiqueta: 'Parciales reprobados', maximo: 25 },
  { clave: 'semanasSinEntregas', etiqueta: 'Semanas sin entregar', maximo: 20 },
  { clave: 'entregas', etiqueta: 'Entregas totales', maximo: 10 },
  { clave: 'cuatrimestre', etiqueta: 'Cuatrimestre de ingreso', maximo: 10 },
  { clave: 'distancia', etiqueta: 'Distancia al campus', maximo: 8 },
  { clave: 'historial', etiqueta: 'Historial del bachillerato', maximo: 10 },
];

function Metrica({
  etiqueta,
  valor,
  detalle,
}: {
  etiqueta: string;
  valor: string;
  detalle?: string;
}) {
  return (
    <div className="metrica">
      <span className="metrica-etiqueta">{etiqueta}</span>
      <strong className="metrica-valor">{valor}</strong>
      {detalle ? <span className="metrica-detalle">{detalle}</span> : null}
    </div>
  );
}

interface Props {
  detalle: DetalleRiesgoEstudiante;
  intervenciones: IntervencionTutoria[];
  alerta: AlertaTutorVista | null;
  onGuardado: () => void;
  recargando?: boolean;
}

export function DetalleRiesgoPanel({
  detalle,
  intervenciones,
  alerta,
  onGuardado,
  recargando = false,
}: Props) {
  const { estudiante, seguimiento, evaluacionActual, comparativaHistorica } = detalle;
  const alertaActual = detalle.alerta ?? alerta;
  const reglaCritica =
    evaluacionActual?.reglaProposicionalActiva ??
    alertaActual?.reglaProposicionalActiva ??
    false;
  const enVentanaTemprana = estudiante.semanaActual >= 1 && estudiante.semanaActual <= 6;
  const cuatrimestrePrioritario = estudiante.cuatrimestreIngreso <= 3;

  const [tipoApoyo, setTipoApoyo] = useState<TipoApoyo | ''>('');
  const [acuerdos, setAcuerdos] = useState('');
  const [marcarAtendida, setMarcarAtendida] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const registrar = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setErrorGeneral(null);
    setErrores({});
    setExito(null);

    const alertaId = alertaActual?.id;
    if (!alertaId) {
      setErrorGeneral(
        'Este estudiante no tiene una alerta activa en este momento, por lo que no es posible registrar un apoyo ligado a ella.',
      );
      return;
    }

    setGuardando(true);
    try {
      await acciones.tutor.registrarIntervencion({
        alertaId,
        estudianteId: estudiante.id,
        tipoApoyo,
        acuerdos,
        marcarAtendida,
      });
      setExito('Intervención registrada correctamente en el historial.');
      setTipoApoyo('');
      setAcuerdos('');
      setMarcarAtendida(false);
      onGuardado();
    } catch (error) {
      setErrores(erroresPorCampo(error));
      setErrorGeneral(mensajeError(error));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section className="panel" aria-label="Panel de explicabilidad del riesgo">
      <header className="panel-cabecera">
        <div>
          <h2>{estudiante.nombreCompleto}</h2>
          <p className="texto-suave">
            Matrícula {estudiante.matricula} · {estudiante.bachilleratoProcedencia}
          </p>
        </div>
        <div className="chips">
          {alertaActual ? <ChipNivel nivel={alertaActual.nivelRiesgo} /> : null}
          {alertaActual ? <ChipEstado estado={alertaActual.estado} /> : null}
          {reglaCritica ? <span className="chip chip-critico">Regla crítica activa</span> : null}
        </div>
      </header>

      <div className="chips chips-meta">
        <span className="chip">{ordinalCuatrimestre(estudiante.cuatrimestreIngreso)}</span>
        <span className="chip">Semana {estudiante.semanaActual}</span>
        <span className="chip">Distancia {formatoNumero(estudiante.distanciaCampusKm)} km</span>
        {enVentanaTemprana ? (
          <span className="chip chip-prioritario">Ventana temprana (semanas 1-6)</span>
        ) : null}
        {cuatrimestrePrioritario ? (
          <span className="chip chip-prioritario">Cuatrimestre prioritario (1-3)</span>
        ) : null}
      </div>

      {reglaCritica ? (
        <div className="aviso-critico" role="alert">
          <strong>⚠ Alerta crítica visible para tutoría</strong>
          <p>
            Se cumple la regla: (asistencia menor al 70% y 2 o más parciales reprobados) o 3 o
            más semanas seguidas sin entregar tareas. Prioriza el contacto con este estudiante.
          </p>
        </div>
      ) : null}

      {!seguimiento ? (
        <AvisoInfo>
          El docente todavía no ha capturado datos académicos de este estudiante. Cuando lo
          haga, aquí verás el desglose completo de los motivos.
        </AvisoInfo>
      ) : (
        <>
          <div className="seccion">
            <h3 className="seccion-titulo">Motivos del riesgo</h3>
            <div className="metricas">
              <Metrica
                etiqueta="Asistencia"
                valor={`${formatoNumero(seguimiento.porcentajeAsistencia)}%`}
                detalle={
                  seguimiento.porcentajeAsistencia < 70
                    ? 'Por debajo del 70% requerido'
                    : 'Por encima del mínimo'
                }
              />
              <Metrica
                etiqueta="Entregas completadas"
                valor={`${formatoNumero(seguimiento.entregasTotalesPorcentaje)}%`}
                detalle="Del total esperado en el periodo"
              />
              <Metrica
                etiqueta="Parciales reprobados"
                valor={String(seguimiento.parcialesReprobados)}
                detalle="2 o más encienden la señal académica"
              />
              <Metrica
                etiqueta="Semanas sin entregar"
                valor={String(seguimiento.semanasSinEntregasConsecutivas)}
                detalle="3 o más activan la alerta"
              />
              <Metrica
                etiqueta="Distancia al campus"
                valor={`${formatoNumero(estudiante.distanciaCampusKm)} km`}
                detalle={
                  estudiante.distanciaCampusKm > 20
                    ? 'Más de 20 km agrava el traslado'
                    : 'Dentro del rango habitual'
                }
              />
            </div>
          </div>

          <div className="seccion barra-seccion">
            <Barra
              etiqueta="Asistencia a clases"
              valor={seguimiento.porcentajeAsistencia}
              detalle={`${formatoNumero(seguimiento.porcentajeAsistencia)}%`}
            />
            <Barra
              etiqueta="Entregas completadas"
              valor={seguimiento.entregasTotalesPorcentaje}
              detalle={`${formatoNumero(seguimiento.entregasTotalesPorcentaje)}%`}
            />
          </div>

          {evaluacionActual ? (
            <div className="seccion">
              <h3 className="seccion-titulo">Cómo se forma la evaluación</h3>
              <p className="texto-suave texto-pequeno">
                Puntaje actual {formatoNumero(evaluacionActual.puntajeRiesgo)} de 100 · nivel{' '}
                {evaluacionActual.nivelRiesgo}. Cada componente explica cuánto aporta al riesgo.
              </p>
              <div className="desglose">
                {COMPONENTES_DESGLOSE.map((componente) => {
                  const valor = evaluacionActual.desglose[componente.clave];
                  return (
                    <Barra
                      key={componente.clave}
                      etiqueta={componente.etiqueta}
                      valor={valor}
                      maximo={componente.maximo}
                      detalle={`${formatoNumero(valor)} / ${componente.maximo} pts`}
                      destacada={componente.clave === 'asistencia'}
                    />
                  );
                })}
              </div>
            </div>
          ) : null}
        </>
      )}

      {evaluacionActual ? (
        <div className="seccion">
          <h3 className="seccion-titulo">Factores explicativos</h3>
          <ul className="lista-factores">
            {evaluacionActual.factoresExplicativos.map((factor, indice) => (
              <li key={`${indice}-${factor.slice(0, 24)}`}>
                <span className="factor-numero" aria-hidden="true">
                  {indice + 1}
                </span>
                <span>{factor}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="seccion">
        <h3 className="seccion-titulo">Comparativa histórica 2021-2025</h3>
        <div className="bloque-comparativa">
          <div className="comparativa-cabecera">
            <div>
              <span className="texto-suave texto-pequeno">Bachillerato de procedencia</span>
              <strong>{comparativaHistorica.bachillerato}</strong>
            </div>
            <div>
              <span className="texto-suave texto-pequeno">Cuatrimestre comparado</span>
              <strong>{ordinalCuatrimestre(comparativaHistorica.cuatrimestre)}</strong>
            </div>
          </div>
          <Barra
            etiqueta="Deserción histórica del bachillerato"
            valor={comparativaHistorica.tasaDesercionBachillerato}
            detalle={`${formatoNumero(comparativaHistorica.tasaDesercionBachillerato, 2)}%`}
            destacada
          />
          <Barra
            etiqueta="Promedio institucional"
            valor={comparativaHistorica.tasaDesercionPromedioInstitucional}
            detalle={`${formatoNumero(comparativaHistorica.tasaDesercionPromedioInstitucional, 2)}%`}
          />
          <div className="comparativa-pie">
            <span className="chip">
              {comparativaHistorica.diferenciaPuntos > 0 ? '+' : ''}
              {formatoNumero(comparativaHistorica.diferenciaPuntos, 2)} puntos vs. promedio
            </span>
            <span className="chip">
              {comparativaHistorica.registrosConsiderados} registros de{' '}
              {comparativaHistorica.generaciones.join(', ')}
            </span>
          </div>
        </div>
      </div>

      <div className="panel-columnas">
        <div className="bloque">
          <h3 className="bloque-titulo">Registrar apoyo</h3>
          <p className="texto-suave texto-pequeno">
            Documenta la ayuda brindada y los acuerdos con el estudiante.
          </p>

          {exito ? <AvisoExito mensaje={exito} /> : null}
          {errorGeneral ? <AvisoError mensaje={errorGeneral} /> : null}

          <form onSubmit={registrar} noValidate>
            <div className={`campo${errores.tipoApoyo ? ' campo-con-error' : ''}`}>
              <label htmlFor="tipoApoyo">Tipo de apoyo</label>
              <select
                id="tipoApoyo"
                value={tipoApoyo}
                onChange={(evento) => setTipoApoyo(evento.target.value as TipoApoyo | '')}
                aria-invalid={Boolean(errores.tipoApoyo)}
              >
                <option value="">Selecciona una opción</option>
                {TIPOS_APOYO.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>
              {errores.tipoApoyo ? (
                <span className="campo-error-texto">{errores.tipoApoyo}</span>
              ) : null}
            </div>

            <div className={`campo${errores.acuerdos ? ' campo-con-error' : ''}`}>
              <label htmlFor="acuerdos">Acuerdos y observaciones</label>
              <textarea
                id="acuerdos"
                rows={4}
                maxLength={500}
                placeholder="Ej. Se acordó un plan de estudio semanal y revisión de avances cada viernes."
                value={acuerdos}
                onChange={(evento) => setAcuerdos(evento.target.value)}
                aria-invalid={Boolean(errores.acuerdos)}
              />
              <span className="contador-caracteres">{acuerdos.trim().length} / 500</span>
              {errores.acuerdos ? (
                <span className="campo-error-texto">{errores.acuerdos}</span>
              ) : null}
            </div>

            <label className="campo-check">
              <input
                type="checkbox"
                checked={marcarAtendida}
                onChange={(evento) => setMarcarAtendida(evento.target.checked)}
              />
              <span>Marcar la alerta como atendida al guardar este apoyo.</span>
            </label>

            <button
              type="submit"
              className="boton boton-primario boton-bloque"
              disabled={guardando || recargando}
            >
              {guardando ? 'Guardando…' : 'Guardar intervención'}
            </button>
          </form>
        </div>

        <div className="bloque">
          <h3 className="bloque-titulo">Historial de intervenciones</h3>
          {intervenciones.length === 0 ? (
            <MensajeVacio
              titulo="Sin apoyos registrados"
              mensaje="Aún no se ha documentado ninguna intervención para este estudiante."
              icono="0"
            />
          ) : (
            <ul className="historial">
              {intervenciones.map((intervencion) => (
                <li key={intervencion.id}>
                  <div className="historial-cabecera">
                    <span className="historial-tipo">{intervencion.tipoApoyo}</span>
                    <span className="texto-suave texto-pequeno">
                      {formatoFecha(intervencion.fechaRegistro)}
                    </span>
                  </div>
                  <p>{intervencion.acuerdos}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {alertaActual ? (
        <p className="panel-pie texto-suave texto-pequeno">
          Alerta generada el {formatoFecha(alertaActual.fechaGeneracion)} · Estado actual:{' '}
          {etiquetaEstado[alertaActual.estado]}. Este sistema no cuenta con opciones de baja;
          solo registra apoyos y seguimiento.
        </p>
      ) : null}
    </section>
  );
}
