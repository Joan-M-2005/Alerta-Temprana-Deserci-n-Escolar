import { useCallback, useEffect, useState } from 'react';
import {
  acciones,
  erroresPorCampo,
  mensajeError,
  type EstudianteDocenteVista,
} from '../../infrastructure/composition';
import { AvisoExito, Cargando, MensajeError, MensajeVacio } from '../components/Estados';
import { formatoFecha } from '../utils/formato';

interface FormularioCaptura {
  porcentajeAsistencia: string;
  parcialesReprobados: string;
  semanasSinEntregasConsecutivas: string;
  entregasTotalesPorcentaje: string;
}

const aTexto = (valor: number | null | undefined): string =>
  valor === null || valor === undefined ? '' : String(valor);

function FilaCaptura({
  vista,
  onGuardado,
}: {
  vista: EstudianteDocenteVista;
  onGuardado: (mensaje: string) => void;
}) {
  const [formulario, setFormulario] = useState<FormularioCaptura>({
    porcentajeAsistencia: aTexto(vista.seguimiento?.porcentajeAsistencia),
    parcialesReprobados: aTexto(vista.seguimiento?.parcialesReprobados),
    semanasSinEntregasConsecutivas: aTexto(
      vista.seguimiento?.semanasSinEntregasConsecutivas,
    ),
    entregasTotalesPorcentaje: aTexto(vista.seguimiento?.entregasTotalesPorcentaje),
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [ultimaActualizacion, setUltimaActualizacion] = useState<string | null>(
    vista.seguimiento?.ultimaActualizacion ?? null,
  );

  const actualizar = (campo: keyof FormularioCaptura, valor: string) => {
    setFormulario((anterior) => ({ ...anterior, [campo]: valor }));
    setErrores((anteriores) => {
      if (!anteriores[campo]) return anteriores;
      const copia = { ...anteriores };
      delete copia[campo];
      return copia;
    });
  };

  const guardar = async () => {
    setGuardando(true);
    setErrores({});
    setErrorGeneral(null);
    try {
      const confirmacion = await acciones.docente.registrarSeguimiento({
        estudianteId: vista.estudiante.id,
        porcentajeAsistencia: formulario.porcentajeAsistencia,
        parcialesReprobados: formulario.parcialesReprobados,
        semanasSinEntregasConsecutivas: formulario.semanasSinEntregasConsecutivas,
        entregasTotalesPorcentaje: formulario.entregasTotalesPorcentaje,
      });
      setUltimaActualizacion(confirmacion.actualizadoEn);
      onGuardado(confirmacion.mensaje);
    } catch (error) {
      setErrores(erroresPorCampo(error));
      setErrorGeneral(mensajeError(error));
    } finally {
      setGuardando(false);
    }
  };

  const claseCampo = (campo: string) => `campo campo-tabla${errores[campo] ? ' campo-con-error' : ''}`;

  return (
    <tr>
      <td data-label="Estudiante">
        <strong>{vista.estudiante.nombreCompleto}</strong>
        <span className="celda-secundaria">Matrícula {vista.estudiante.matricula}</span>
      </td>
      <td data-label="Cuatrimestre">{vista.estudiante.cuatrimestreIngreso}.º</td>
      <td data-label="Semana">{vista.estudiante.semanaActual}</td>
      <td data-label="Asistencia (%)">
        <div className={claseCampo('porcentajeAsistencia')}>
          <input
            className="entrada-tabla"
            type="number"
            min={0}
            max={100}
            step="0.1"
            inputMode="decimal"
            value={formulario.porcentajeAsistencia}
            onChange={(evento) => actualizar('porcentajeAsistencia', evento.target.value)}
            aria-label={`Asistencia de ${vista.estudiante.nombreCompleto}`}
          />
          {errores.porcentajeAsistencia ? (
            <span className="campo-error-texto">{errores.porcentajeAsistencia}</span>
          ) : null}
        </div>
      </td>
      <td data-label="Parciales reprobados">
        <div className={claseCampo('parcialesReprobados')}>
          <input
            className="entrada-tabla"
            type="number"
            min={0}
            max={10}
            step="1"
            inputMode="numeric"
            value={formulario.parcialesReprobados}
            onChange={(evento) => actualizar('parcialesReprobados', evento.target.value)}
            aria-label={`Parciales reprobados de ${vista.estudiante.nombreCompleto}`}
          />
          {errores.parcialesReprobados ? (
            <span className="campo-error-texto">{errores.parcialesReprobados}</span>
          ) : null}
        </div>
      </td>
      <td data-label="Semanas sin entregar">
        <div className={claseCampo('semanasSinEntregasConsecutivas')}>
          <input
            className="entrada-tabla"
            type="number"
            min={0}
            max={15}
            step="1"
            inputMode="numeric"
            value={formulario.semanasSinEntregasConsecutivas}
            onChange={(evento) =>
              actualizar('semanasSinEntregasConsecutivas', evento.target.value)
            }
            aria-label={`Semanas sin entregar de ${vista.estudiante.nombreCompleto}`}
          />
          {errores.semanasSinEntregasConsecutivas ? (
            <span className="campo-error-texto">
              {errores.semanasSinEntregasConsecutivas}
            </span>
          ) : null}
        </div>
      </td>
      <td data-label="Entregas (%)">
        <div className={claseCampo('entregasTotalesPorcentaje')}>
          <input
            className="entrada-tabla"
            type="number"
            min={0}
            max={100}
            step="0.1"
            inputMode="decimal"
            value={formulario.entregasTotalesPorcentaje}
            onChange={(evento) =>
              actualizar('entregasTotalesPorcentaje', evento.target.value)
            }
            aria-label={`Entregas de ${vista.estudiante.nombreCompleto}`}
          />
          {errores.entregasTotalesPorcentaje ? (
            <span className="campo-error-texto">{errores.entregasTotalesPorcentaje}</span>
          ) : null}
        </div>
      </td>
      <td data-label="Última actualización">
        <span className="texto-suave texto-pequeno">{formatoFecha(ultimaActualizacion)}</span>
      </td>
      <td data-label="Acción" className="celda-accion">
        <button
          type="button"
          className="boton boton-primario boton-pequeno"
          onClick={() => void guardar()}
          disabled={guardando}
        >
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        {errorGeneral ? (
          <span className="campo-error-texto texto-bloque">{errorGeneral}</span>
        ) : null}
      </td>
    </tr>
  );
}

export function DocentePage() {
  const [vistas, setVistas] = useState<EstudianteDocenteVista[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const lista = await acciones.docente.obtenerEstudiantes();
      setVistas(lista);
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
          <h1 className="pagina-titulo">Captura académica</h1>
          <p className="pagina-subtitulo">
            Registra la asistencia, los parciales reprobados, las semanas sin entregar tareas
            y el porcentaje de entregas de tus estudiantes.
          </p>
        </div>
        <span className="chip chip-info">{vistas.length} estudiantes</span>
      </header>

      <div className="aviso aviso-info">
        Esta pantalla es exclusivamente de captura académica. Al guardar, recibirás
        únicamente la confirmación del registro.
      </div>

      {exito ? <AvisoExito mensaje={exito} /> : null}

      {cargando ? (
        <div className="tarjeta">
          <Cargando mensaje="Cargando la lista de estudiantes…" />
        </div>
      ) : error ? (
        <div className="tarjeta">
          <MensajeError mensaje={error} onReintentar={() => void cargar()} />
        </div>
      ) : vistas.length === 0 ? (
        <div className="tarjeta">
          <MensajeVacio
            titulo="Sin estudiantes asignados"
            mensaje="Todavía no hay estudiantes disponibles para capturar seguimiento."
            icono="○"
          />
        </div>
      ) : (
        <div className="tarjeta">
          <div className="tabla-envoltura">
            <table className="tabla tabla-responsive tabla-docente">
              <thead>
                <tr>
                  <th scope="col">Estudiante</th>
                  <th scope="col">Cuat.</th>
                  <th scope="col">Semana</th>
                  <th scope="col">Asistencia (%)</th>
                  <th scope="col">Parciales reprobados</th>
                  <th scope="col">Semanas sin entregar</th>
                  <th scope="col">Entregas (%)</th>
                  <th scope="col">Última actualización</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>
              <tbody>
                {vistas.map((vista) => (
                  <FilaCaptura
                    key={vista.estudiante.id}
                    vista={vista}
                    onGuardado={(mensaje) => setExito(mensaje)}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <p className="texto-suave texto-pequeno pie-tabla">
            Los datos se guardan por estudiante. La evaluación institucional se actualiza
            internamente y no se expone en esta vista.
          </p>
        </div>
      )}
    </div>
  );
}
