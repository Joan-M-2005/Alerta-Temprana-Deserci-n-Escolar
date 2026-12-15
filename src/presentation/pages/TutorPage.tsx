import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  acciones,
  ESTADOS_ALERTA,
  mensajeError,
  NIVELES_RIESGO,
  type AlertaTutorVista,
  type DetalleRiesgoEstudiante,
  type EstadoAlerta,
  type IntervencionTutoria,
  type NivelRiesgo,
} from '../../infrastructure/composition';
import { DetalleRiesgoPanel } from '../components/DetalleRiesgoPanel';
import {
  AvisoInfo,
  Cargando,
  MensajeError,
  MensajeVacio,
} from '../components/Estados';
import { ChipEstado, ChipNivel } from '../components/Indicadores';
import { useSesion } from '../context/SesionContext';
import { etiquetaEstado, etiquetaNivel, formatoNumero } from '../utils/formato';

type FiltroNivel = NivelRiesgo | 'todos';
type FiltroEstado = EstadoAlerta | 'todos';
type FiltroSemana = number | 'todas';

export function TutorPage() {
  const { usuario } = useSesion();

  const [alertas, setAlertas] = useState<AlertaTutorVista[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filtroNivel, setFiltroNivel] = useState<FiltroNivel>('todos');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('todos');
  const [filtroSemana, setFiltroSemana] = useState<FiltroSemana>('todas');

  const [seleccionId, setSeleccionId] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<DetalleRiesgoEstudiante | null>(null);
  const [intervenciones, setIntervenciones] = useState<IntervencionTutoria[]>([]);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState<string | null>(null);
  const [refresco, setRefresco] = useState(0);

  const cargarAlertas = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    setError(null);
    try {
      const lista = await acciones.tutor.obtenerAlertas();
      setAlertas(lista);
      setSeleccionId((anterior) => {
        if (anterior && lista.some((alerta) => alerta.estudianteId === anterior)) {
          return anterior;
        }
        return lista[0]?.estudianteId ?? null;
      });
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarAlertas();
  }, [cargarAlertas]);

  useEffect(() => {
    if (!seleccionId) {
      setDetalle(null);
      setIntervenciones([]);
      return;
    }
    let activo = true;
    setCargandoDetalle(true);
    setErrorDetalle(null);
    setDetalle((actual) =>
      actual && actual.estudiante.id === seleccionId ? actual : null,
    );
    Promise.all([
      acciones.tutor.obtenerDetalleRiesgo(seleccionId),
      acciones.tutor.obtenerIntervenciones(seleccionId),
    ])
      .then(([detalleCargado, historial]) => {
        if (!activo) return;
        setDetalle(detalleCargado);
        setIntervenciones(historial);
      })
      .catch((err) => {
        if (!activo) return;
        setErrorDetalle(mensajeError(err));
        setDetalle(null);
      })
      .finally(() => {
        if (activo) setCargandoDetalle(false);
      });
    return () => {
      activo = false;
    };
  }, [seleccionId, refresco]);

  const semanasDisponibles = useMemo(
    () =>
      Array.from(new Set(alertas.map((alerta) => alerta.semanaActual))).sort(
        (a, b) => a - b,
      ),
    [alertas],
  );

  const alertasFiltradas = useMemo(() => {
    const filtradas = alertas.filter((alerta) => {
      const coincideNivel = filtroNivel === 'todos' || alerta.nivelRiesgo === filtroNivel;
      const coincideEstado = filtroEstado === 'todos' || alerta.estado === filtroEstado;
      const coincideSemana =
        filtroSemana === 'todas' || alerta.semanaActual === filtroSemana;
      return coincideNivel && coincideEstado && coincideSemana;
    });
    return filtradas.sort((a, b) => {
      const prioridad = Number(b.enVentanaTemprana) - Number(a.enVentanaTemprana);
      if (prioridad !== 0) return prioridad;
      return b.puntajeRiesgo - a.puntajeRiesgo;
    });
  }, [alertas, filtroNivel, filtroEstado, filtroSemana]);

  useEffect(() => {
    if (alertasFiltradas.length === 0) return;
    const sigueVisible = alertasFiltradas.some(
      (alerta) => alerta.estudianteId === seleccionId,
    );
    if (!sigueVisible) {
      setSeleccionId(alertasFiltradas[0].estudianteId);
    }
  }, [alertasFiltradas, seleccionId]);

  const alertaSeleccionada =
    alertas.find((alerta) => alerta.estudianteId === seleccionId) ?? null;

  const totalCriticas = alertas.filter((alerta) => alerta.reglaProposicionalActiva).length;
  const totalPendientes = alertas.filter((alerta) => alerta.estado === 'pendiente').length;

  const recargarDetalle = useCallback(() => {
    setRefresco((valor) => valor + 1);
    void cargarAlertas(true);
  }, [cargarAlertas]);

  return (
    <div>
      <header className="pagina-cabecera">
        <div>
          <h1 className="pagina-titulo">Alertas tempranas de mis tutorados</h1>
          <p className="pagina-subtitulo">
            {usuario?.nombre ? `${usuario.nombre}, revisa` : 'Revisa'} únicamente a los
            estudiantes asignados a tu tutoría. La bandeja prioriza las semanas 1 a 6 y los
            cuatrimestres 1 a 3.
          </p>
        </div>
        <div className="resumen-chips">
          <span className="chip">{alertas.length} alertas</span>
          <span className="chip chip-prioritario">{totalCriticas} críticas</span>
          <span className="chip">{totalPendientes} pendientes</span>
        </div>
      </header>

      {cargando ? (
        <div className="tarjeta">
          <Cargando mensaje="Consultando las alertas de tus tutorados…" />
        </div>
      ) : error ? (
        <div className="tarjeta">
          <MensajeError mensaje={error} onReintentar={() => void cargarAlertas()} />
        </div>
      ) : alertas.length === 0 ? (
        <div className="tarjeta">
          <MensajeVacio
            titulo="Sin alertas por atender"
            mensaje="Ninguno de tus estudiantes asignados tiene una alerta de riesgo activa en este momento."
            icono="✓"
          />
        </div>
      ) : (
        <div className="tutor-layout">
          <aside className="tarjeta tarjeta-bandeja">
            <div className="filtros" aria-label="Filtros de alertas">
              <div className="campo campo-compacto">
                <label htmlFor="filtro-nivel">Nivel</label>
                <select
                  id="filtro-nivel"
                  value={filtroNivel}
                  onChange={(evento) => setFiltroNivel(evento.target.value as FiltroNivel)}
                >
                  <option value="todos">Todos</option>
                  {NIVELES_RIESGO.map((nivel) => (
                    <option key={nivel} value={nivel}>
                      {etiquetaNivel[nivel]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="campo campo-compacto">
                <label htmlFor="filtro-semana">Semana</label>
                <select
                  id="filtro-semana"
                  value={filtroSemana}
                  onChange={(evento) =>
                    setFiltroSemana(
                      evento.target.value === 'todas'
                        ? 'todas'
                        : Number(evento.target.value),
                    )
                  }
                >
                  <option value="todas">Todas</option>
                  {semanasDisponibles.map((semana) => (
                    <option key={semana} value={semana}>
                      Semana {semana}
                    </option>
                  ))}
                </select>
              </div>
              <div className="campo campo-compacto">
                <label htmlFor="filtro-estado">Estado</label>
                <select
                  id="filtro-estado"
                  value={filtroEstado}
                  onChange={(evento) => setFiltroEstado(evento.target.value as FiltroEstado)}
                >
                  <option value="todos">Todos</option>
                  {ESTADOS_ALERTA.map((estado) => (
                    <option key={estado} value={estado}>
                      {etiquetaEstado[estado]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {alertasFiltradas.length === 0 ? (
              <MensajeVacio
                titulo="Ningún resultado"
                mensaje="No hay alertas que coincidan con los filtros seleccionados."
                icono="○"
              />
            ) : (
              <div className="lista-alertas">
                {alertasFiltradas.map((alerta) => {
                  const destacada = alerta.enVentanaTemprana && alerta.cuatrimestreIngreso <= 3;
                  const activa = alerta.estudianteId === seleccionId;
                  return (
                    <button
                      key={alerta.id}
                      type="button"
                      className={`alerta-item${activa ? ' activa' : ''}${
                        destacada ? ' destacada' : ''
                      }`}
                      onClick={() => setSeleccionId(alerta.estudianteId)}
                      aria-pressed={activa}
                    >
                      <span className="alerta-item-cabecera">
                        <strong>{alerta.estudianteNombre}</strong>
                        <ChipNivel nivel={alerta.nivelRiesgo} />
                      </span>
                      <span className="alerta-item-matricula">
                        Matrícula {alerta.matricula}
                      </span>
                      <span className="alerta-item-meta">
                        {alerta.cuatrimestreIngreso}.º cuatrimestre · Semana{' '}
                        {alerta.semanaActual}
                        {alerta.reglaProposicionalActiva ? (
                          <span className="marca-critica">Crítica</span>
                        ) : null}
                      </span>
                      <span className="alerta-item-pie">
                        <ChipEstado estado={alerta.estado} />
                        <span className="texto-suave texto-pequeno">
                          Puntaje {formatoNumero(alerta.puntajeRiesgo)}/100
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          <div>
            {cargandoDetalle && !detalle ? (
              <div className="tarjeta">
                <Cargando mensaje="Preparando el panel de explicabilidad…" />
              </div>
            ) : errorDetalle ? (
              <div className="tarjeta">
                <MensajeError
                  mensaje={errorDetalle}
                  onReintentar={() => setRefresco((valor) => valor + 1)}
                />
              </div>
            ) : detalle ? (
              <DetalleRiesgoPanel
                key={detalle.estudiante.id}
                detalle={detalle}
                intervenciones={intervenciones}
                alerta={alertaSeleccionada}
                onGuardado={recargarDetalle}
                recargando={cargandoDetalle}
              />
            ) : (
              <div className="tarjeta">
                <MensajeVacio
                  titulo="Selecciona una alerta"
                  mensaje="Elige un estudiante de la bandeja para ver los motivos del riesgo y registrar apoyos."
                  icono="←"
                />
                <AvisoInfo>
                  Solo se muestran los estudiantes que tienes asignados y no existe ninguna
                  opción para darlos de baja.
                </AvisoInfo>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
