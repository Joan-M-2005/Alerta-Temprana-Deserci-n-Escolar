import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  acciones,
  mensajeError,
  type AnaliticaCohorte,
} from '../../infrastructure/composition';
import { Cargando, MensajeError, MensajeVacio } from '../components/Estados';
import { Barra, TarjetaMetrica } from '../components/Indicadores';
import { formatoFecha, formatoNumero, ordinalCuatrimestre } from '../utils/formato';

export function CoordinadorPage() {
  const [analitica, setAnalitica] = useState<AnaliticaCohorte | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const datos = await acciones.coordinador.obtenerAnalitica();
      setAnalitica(datos);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return (
    <div>
      <header className="pagina-cabecera">
        <div>
          <h1 className="pagina-titulo">Resumen general de la cohorte</h1>
          <p className="pagina-subtitulo">
            Retención de 1.º a 3.º cuatrimestre, comparación por bachillerato de origen y
            cumplimiento de las alertas atendidas.
          </p>
        </div>
        <Link className="boton boton-primario" to="/coordinador/estudiantes">
          Gestionar estudiantes
        </Link>
      </header>

      {cargando ? (
        <div className="tarjeta">
          <Cargando mensaje="Calculando las métricas de la cohorte…" />
        </div>
      ) : error ? (
        <div className="tarjeta">
          <MensajeError mensaje={error} onReintentar={() => void cargar()} />
        </div>
      ) : !analitica ? (
        <div className="tarjeta">
          <MensajeVacio
            titulo="Sin analítica disponible"
            mensaje="Aún no hay datos suficientes para generar el resumen de la cohorte."
          />
        </div>
      ) : analitica.totalEstudiantes === 0 ? (
        <div className="tarjeta">
          <MensajeVacio
            titulo="Todavía no hay estudiantes registrados"
            mensaje="Registra estudiantes para comenzar a generar indicadores de retención y atención."
            icono="○"
          />
        </div>
      ) : (
        <>
          <div className="metricas metricas-dashboard">
            <TarjetaMetrica
              etiqueta="Estudiantes"
              valor={analitica.totalEstudiantes}
              detalle={`${analitica.totalTutores} tutores activos`}
            />
            <TarjetaMetrica
              etiqueta="Alertas registradas"
              valor={analitica.totalAlertas}
              detalle={`${analitica.alertasPendientes} pendientes · ${analitica.alertasEnSeguimiento} en seguimiento`}
            />
            <TarjetaMetrica
              etiqueta="Alertas atendidas"
              valor={`${formatoNumero(analitica.tasaAtencionGlobal)}%`}
              detalle={`${analitica.alertasAtendidas} de ${analitica.totalAlertas} alertas`}
            />
            <TarjetaMetrica
              etiqueta="Generaciones analizadas"
              valor={analitica.generacionesHistoricas.length}
              detalle={analitica.generacionesHistoricas.join(' · ')}
            />
          </div>

          <div className="dashboard-grid">
            <section className="tarjeta">
              <div className="tarjeta-cabecera">
                <div>
                  <h2 className="tarjeta-titulo">Retención por cuatrimestre</h2>
                  <p className="texto-suave texto-pequeno">
                    Estimación con la deserción histórica 2021-2025. Los cuatrimestres 1 a 3
                    son prioritarios.
                  </p>
                </div>
              </div>
              <div className="grafica">
                {analitica.porCuatrimestre.map((fila) => (
                  <div
                    key={fila.cuatrimestre}
                    className={`grafica-fila${
                      fila.cuatrimestre <= 3 ? ' grafica-fila-prioritaria' : ''
                    }`}
                  >
                    <div className="grafica-label">
                      <strong>{ordinalCuatrimestre(fila.cuatrimestre)}</strong>
                      <span className="texto-suave texto-pequeno">
                        {fila.totalEstudiantes} estudiantes · {fila.estudiantesConAlerta} con
                        alerta
                      </span>
                    </div>
                    <Barra
                      etiqueta="Retención estimada"
                      valor={fila.tasaRetencionEstimada}
                      detalle={`${formatoNumero(fila.tasaRetencionEstimada)}%`}
                      destacada={fila.cuatrimestre <= 3}
                    />
                    <div className="grafica-extra">
                      <span className="chip">
                        Atención {formatoNumero(fila.tasaAtencion)}%
                      </span>
                      <span className="chip">
                        Deserción histórica {formatoNumero(fila.tasaDesercionHistoricaPromedio, 2)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="tarjeta">
              <div className="tarjeta-cabecera">
                <div>
                  <h2 className="tarjeta-titulo">Atención de alertas</h2>
                  <p className="texto-suave texto-pequeno">
                    Seguimiento global de las alertas de la cohorte.
                  </p>
                </div>
              </div>

              <div className="atencion-principal">
                <span className="atencion-valor">
                  {formatoNumero(analitica.tasaAtencionGlobal)}%
                </span>
                <span className="texto-suave texto-pequeno">de alertas atendidas</span>
              </div>

              <div className="grafica">
                <Barra
                  etiqueta="Pendientes"
                  valor={analitica.alertasPendientes}
                  maximo={Math.max(analitica.totalAlertas, 1)}
                  detalle={`${analitica.alertasPendientes} alertas`}
                />
                <Barra
                  etiqueta="En seguimiento"
                  valor={analitica.alertasEnSeguimiento}
                  maximo={Math.max(analitica.totalAlertas, 1)}
                  detalle={`${analitica.alertasEnSeguimiento} alertas`}
                />
                <Barra
                  etiqueta="Atendidas"
                  valor={analitica.alertasAtendidas}
                  maximo={Math.max(analitica.totalAlertas, 1)}
                  detalle={`${analitica.alertasAtendidas} alertas`}
                  destacada
                />
              </div>

              <div className="nota-dashboard">
                <span aria-hidden="true">i</span>
                <p>
                  La tasa de atención mide las alertas en estado «atendida» sobre el total de
                  alertas vigentes. No existe ninguna acción de baja académica en el sistema.
                </p>
              </div>
            </section>
          </div>

          <section className="tarjeta seccion-dashboard">
            <div className="tarjeta-cabecera">
              <div>
                <h2 className="tarjeta-titulo">Comparación por bachillerato de origen</h2>
                <p className="texto-suave texto-pequeno">
                  Retención estimada y deserción histórica de las generaciones 2021-2025 por
                  bachillerato de procedencia.
                </p>
              </div>
            </div>

            <div className="bachilleratos-grid">
              {analitica.porBachillerato.map((fila) => (
                <div key={fila.bachillerato} className="bachillerato-tarjeta">
                  <div className="bachillerato-cabecera">
                    <strong>{fila.bachillerato}</strong>
                    <span className="chip">{fila.totalEstudiantes} estudiantes</span>
                  </div>
                  <Barra
                    etiqueta="Retención estimada"
                    valor={fila.tasaRetencionEstimada}
                    detalle={`${formatoNumero(fila.tasaRetencionEstimada)}%`}
                    destacada
                  />
                  <Barra
                    etiqueta="Deserción histórica"
                    valor={fila.tasaDesercionHistoricaPromedio}
                    detalle={`${formatoNumero(fila.tasaDesercionHistoricaPromedio, 2)}%`}
                  />
                  <p className="texto-suave texto-pequeno">
                    {fila.estudiantesConAlerta} estudiantes con alerta vigente · promedio de
                    riesgo {formatoNumero(fila.promedioPuntajeRiesgo)}/100
                  </p>
                </div>
              ))}
            </div>
          </section>

          <p className="texto-suave texto-pequeno pie-dashboard">
            Datos generados el {formatoFecha(analitica.generadoEn)}. Las métricas agregadas no
            exponen información individual de los estudiantes.
          </p>
        </>
      )}
    </div>
  );
}
