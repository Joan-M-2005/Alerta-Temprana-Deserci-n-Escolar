import { useCallback, useEffect, useState } from 'react';
import {
  acciones,
  erroresPorCampo,
  mensajeError,
  type DatosEstudiante,
  type Estudiante,
  type Usuario,
} from '../../infrastructure/composition';
import {
  AvisoExito,
  Cargando,
  MensajeError,
  MensajeVacio,
} from '../components/Estados';
import { formatoNumero } from '../utils/formato';

interface FormularioEstudiante {
  matricula: string;
  nombreCompleto: string;
  cuatrimestreIngreso: string;
  semanaActual: string;
  bachilleratoProcedencia: string;
  distanciaCampusKm: string;
  tutorId: string;
}

const crearFormularioVacio = (tutores: Usuario[]): FormularioEstudiante => ({
  matricula: '',
  nombreCompleto: '',
  cuatrimestreIngreso: '1',
  semanaActual: '1',
  bachilleratoProcedencia: '',
  distanciaCampusKm: '',
  tutorId: tutores[0]?.id ?? '',
});

function AsignacionTutor({
  estudiante,
  tutores,
  onAsignado,
}: {
  estudiante: Estudiante;
  tutores: Usuario[];
  onAsignado: (actualizado: Estudiante, mensaje: string) => void;
}) {
  const [tutorId, setTutorId] = useState(estudiante.tutorId);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const asignar = async () => {
    setGuardando(true);
    setError(null);
    try {
      const actualizado = await acciones.coordinador.asignarTutor(
        estudiante.id,
        tutorId,
      );
      const tutor = tutores.find((item) => item.id === actualizado.tutorId);
      onAsignado(
        actualizado,
        `Tutor asignado a ${actualizado.nombreCompleto}: ${tutor?.nombre ?? 'tutor seleccionado'}.`,
      );
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="asignacion-tutor">
      <select
        className="entrada-tabla"
        value={tutorId}
        onChange={(evento) => setTutorId(evento.target.value)}
        aria-label={`Tutor asignado a ${estudiante.nombreCompleto}`}
      >
        {tutores.map((tutor) => (
          <option key={tutor.id} value={tutor.id}>
            {tutor.nombre}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="boton boton-suave boton-pequeno"
        onClick={() => void asignar()}
        disabled={guardando || tutorId === estudiante.tutorId}
      >
        {guardando ? '…' : 'Asignar'}
      </button>
      {error ? <span className="campo-error-texto">{error}</span> : null}
    </div>
  );
}

export function EstudiantesPage() {
  const [estudiantes, setEstudiantes] = useState<Estudiante[]>([]);
  const [tutores, setTutores] = useState<Usuario[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [busqueda, setBusqueda] = useState('');
  const [formulario, setFormulario] = useState<FormularioEstudiante>(
    crearFormularioVacio([]),
  );
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    setError(null);
    try {
      const [listaEstudiantes, listaTutores] = await Promise.all([
        acciones.coordinador.listarEstudiantes(),
        acciones.coordinador.obtenerTutores(),
      ]);
      setEstudiantes(listaEstudiantes);
      setTutores(listaTutores);
      setFormulario((anterior) =>
        anterior.tutorId || listaTutores.length === 0
          ? anterior
          : { ...anterior, tutorId: listaTutores[0].id },
      );
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const actualizar = (campo: keyof FormularioEstudiante, valor: string) => {
    setFormulario((anterior) => ({ ...anterior, [campo]: valor }));
    setErrores((anteriores) => {
      if (!anteriores[campo]) return anteriores;
      const copia = { ...anteriores };
      delete copia[campo];
      return copia;
    });
  };

  const limpiarFormulario = () => {
    setEditandoId(null);
    setFormulario(crearFormularioVacio(tutores));
    setErrores({});
    setErrorFormulario(null);
  };

  const iniciarEdicion = (estudiante: Estudiante) => {
    setEditandoId(estudiante.id);
    setErrorFormulario(null);
    setErrores({});
    setExito(null);
    setFormulario({
      matricula: estudiante.matricula,
      nombreCompleto: estudiante.nombreCompleto,
      cuatrimestreIngreso: String(estudiante.cuatrimestreIngreso),
      semanaActual: String(estudiante.semanaActual),
      bachilleratoProcedencia: estudiante.bachilleratoProcedencia,
      distanciaCampusKm: String(estudiante.distanciaCampusKm),
      tutorId: estudiante.tutorId,
    });
    document
      .getElementById('formulario-estudiante')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const enviar = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setGuardando(true);
    setErrores({});
    setErrorFormulario(null);
    setExito(null);

    const datos: DatosEstudiante = {
      matricula: formulario.matricula,
      nombreCompleto: formulario.nombreCompleto,
      cuatrimestreIngreso: formulario.cuatrimestreIngreso,
      semanaActual: formulario.semanaActual,
      bachilleratoProcedencia: formulario.bachilleratoProcedencia,
      distanciaCampusKm: formulario.distanciaCampusKm,
      tutorId: formulario.tutorId,
    };

    try {
      if (editandoId) {
        const actualizado = await acciones.coordinador.editarEstudiante(
          editandoId,
          datos,
        );
        setExito(`Datos de ${actualizado.nombreCompleto} actualizados correctamente.`);
      } else {
        const creado = await acciones.coordinador.registrarEstudiante(datos);
        setExito(
          `Estudiante ${creado.nombreCompleto} registrado. El seguimiento se habilitará cuando el docente capture sus datos.`,
        );
      }
      limpiarFormulario();
      await cargar(true);
    } catch (err) {
      setErrores(erroresPorCampo(err));
      setErrorFormulario(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  const alAsignar = (actualizado: Estudiante, mensaje: string) => {
    setEstudiantes((lista) =>
      lista.map((estudiante) =>
        estudiante.id === actualizado.id ? actualizado : estudiante,
      ),
    );
    setExito(mensaje);
  };

  const textoBusqueda = busqueda.trim().toLowerCase();
  const filtrados = estudiantes.filter((estudiante) => {
    const tutor = tutores.find((item) => item.id === estudiante.tutorId);
    const contenido =
      `${estudiante.nombreCompleto} ${estudiante.matricula} ${estudiante.bachilleratoProcedencia} ${tutor?.nombre ?? ''}`.toLowerCase();
    return contenido.includes(textoBusqueda);
  });

  return (
    <div>
      <header className="pagina-cabecera">
        <div>
          <h1 className="pagina-titulo">Gestión de estudiantes</h1>
          <p className="pagina-subtitulo">
            Registra estudiantes, edita sus datos y asigna tutores. El sistema no cuenta con
            ninguna opción de baja académica.
          </p>
        </div>
        <span className="chip chip-info">{estudiantes.length} estudiantes</span>
      </header>

      {exito ? <AvisoExito mensaje={exito} /> : null}

      {cargando ? (
        <div className="tarjeta">
          <Cargando mensaje="Cargando estudiantes y tutores…" />
        </div>
      ) : error ? (
        <div className="tarjeta">
          <MensajeError mensaje={error} onReintentar={() => void cargar()} />
        </div>
      ) : (
        <div className="gestion-layout">
          <section className="tarjeta" id="formulario-estudiante">
            <h2 className="tarjeta-titulo">
              {editandoId ? 'Editar estudiante' : 'Registrar estudiante'}
            </h2>
            <p className="texto-suave texto-pequeno">
              {editandoId
                ? 'Actualiza la información del estudiante y guarda los cambios.'
                : 'Completa los datos para incorporar al estudiante al monitoreo.'}
            </p>

            {errorFormulario ? (
              <div className="aviso aviso-error" role="alert">
                {errorFormulario}
              </div>
            ) : null}

            <form onSubmit={enviar} noValidate>
              <div className={`campo${errores.matricula ? ' campo-con-error' : ''}`}>
                <label htmlFor="matricula">Matrícula</label>
                <input
                  id="matricula"
                  type="text"
                  maxLength={20}
                  placeholder="20261045"
                  value={formulario.matricula}
                  onChange={(evento) => actualizar('matricula', evento.target.value)}
                />
                {errores.matricula ? (
                  <span className="campo-error-texto">{errores.matricula}</span>
                ) : null}
              </div>

              <div
                className={`campo${errores.nombreCompleto ? ' campo-con-error' : ''}`}
              >
                <label htmlFor="nombreCompleto">Nombre completo</label>
                <input
                  id="nombreCompleto"
                  type="text"
                  maxLength={100}
                  placeholder="Nombre completo del estudiante"
                  value={formulario.nombreCompleto}
                  onChange={(evento) => actualizar('nombreCompleto', evento.target.value)}
                />
                {errores.nombreCompleto ? (
                  <span className="campo-error-texto">{errores.nombreCompleto}</span>
                ) : null}
              </div>

              <div className="form-grid">
                <div
                  className={`campo${errores.cuatrimestreIngreso ? ' campo-con-error' : ''}`}
                >
                  <label htmlFor="cuatrimestreIngreso">Cuatrimestre (1-10)</label>
                  <input
                    id="cuatrimestreIngreso"
                    type="number"
                    min={1}
                    max={10}
                    step={1}
                    value={formulario.cuatrimestreIngreso}
                    onChange={(evento) =>
                      actualizar('cuatrimestreIngreso', evento.target.value)
                    }
                  />
                  {errores.cuatrimestreIngreso ? (
                    <span className="campo-error-texto">
                      {errores.cuatrimestreIngreso}
                    </span>
                  ) : null}
                </div>

                <div className={`campo${errores.semanaActual ? ' campo-con-error' : ''}`}>
                  <label htmlFor="semanaActual">Semana (1-15)</label>
                  <input
                    id="semanaActual"
                    type="number"
                    min={1}
                    max={15}
                    step={1}
                    value={formulario.semanaActual}
                    onChange={(evento) => actualizar('semanaActual', evento.target.value)}
                  />
                  {errores.semanaActual ? (
                    <span className="campo-error-texto">{errores.semanaActual}</span>
                  ) : null}
                </div>
              </div>

              <div
                className={`campo${errores.bachilleratoProcedencia ? ' campo-con-error' : ''}`}
              >
                <label htmlFor="bachilleratoProcedencia">Bachillerato de procedencia</label>
                <input
                  id="bachilleratoProcedencia"
                  type="text"
                  maxLength={100}
                  placeholder="CECyTEG, CBTis, SABES…"
                  value={formulario.bachilleratoProcedencia}
                  onChange={(evento) =>
                    actualizar('bachilleratoProcedencia', evento.target.value)
                  }
                />
                {errores.bachilleratoProcedencia ? (
                  <span className="campo-error-texto">
                    {errores.bachilleratoProcedencia}
                  </span>
                ) : null}
              </div>

              <div
                className={`campo${errores.distanciaCampusKm ? ' campo-con-error' : ''}`}
              >
                <label htmlFor="distanciaCampusKm">Distancia al campus (km)</label>
                <input
                  id="distanciaCampusKm"
                  type="number"
                  min={0}
                  max={300}
                  step="0.1"
                  placeholder="Ej. 21.5"
                  value={formulario.distanciaCampusKm}
                  onChange={(evento) =>
                    actualizar('distanciaCampusKm', evento.target.value)
                  }
                />
                {errores.distanciaCampusKm ? (
                  <span className="campo-error-texto">{errores.distanciaCampusKm}</span>
                ) : null}
              </div>

              <div className={`campo${errores.tutorId ? ' campo-con-error' : ''}`}>
                <label htmlFor="tutorId">Tutor asignado</label>
                <select
                  id="tutorId"
                  value={formulario.tutorId}
                  onChange={(evento) => actualizar('tutorId', evento.target.value)}
                >
                  <option value="">Selecciona un tutor</option>
                  {tutores.map((tutor) => (
                    <option key={tutor.id} value={tutor.id}>
                      {tutor.nombre}
                    </option>
                  ))}
                </select>
                {errores.tutorId ? (
                  <span className="campo-error-texto">{errores.tutorId}</span>
                ) : null}
              </div>

              <div className="acciones-formulario">
                <button
                  type="submit"
                  className="boton boton-primario"
                  disabled={guardando}
                >
                  {guardando
                    ? 'Guardando…'
                    : editandoId
                      ? 'Guardar cambios'
                      : 'Registrar estudiante'}
                </button>
                {editandoId ? (
                  <button
                    type="button"
                    className="boton boton-fantasma"
                    onClick={limpiarFormulario}
                    disabled={guardando}
                  >
                    Cancelar edición
                  </button>
                ) : null}
              </div>
            </form>
          </section>

          <section className="tarjeta">
            <div className="tabla-cabecera">
              <h2 className="tarjeta-titulo">Estudiantes registrados</h2>
              <div className="buscador">
                <label htmlFor="buscador-estudiantes" className="texto-oculto">
                  Buscar estudiante
                </label>
                <input
                  id="buscador-estudiantes"
                  type="search"
                  placeholder="Buscar por nombre, matrícula, bachillerato o tutor…"
                  value={busqueda}
                  onChange={(evento) => setBusqueda(evento.target.value)}
                />
              </div>
            </div>

            {filtrados.length === 0 ? (
              <MensajeVacio
                titulo={estudiantes.length === 0 ? 'Sin estudiantes registrados' : 'Sin resultados'}
                mensaje={
                  estudiantes.length === 0
                    ? 'Usa el formulario para registrar al primer estudiante.'
                    : 'Prueba con otro nombre, matrícula, bachillerato o tutor.'
                }
                icono="○"
              />
            ) : (
              <div className="tabla-envoltura">
                <table className="tabla tabla-responsive">
                  <thead>
                    <tr>
                      <th scope="col">Estudiante</th>
                      <th scope="col">Cuat. / Semana</th>
                      <th scope="col">Bachillerato</th>
                      <th scope="col">Distancia</th>
                      <th scope="col">Tutor</th>
                      <th scope="col">Asignar tutor</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.map((estudiante) => {
                      const tutor = tutores.find(
                        (item) => item.id === estudiante.tutorId,
                      );
                      return (
                        <tr key={estudiante.id}>
                          <td data-label="Estudiante">
                            <strong>{estudiante.nombreCompleto}</strong>
                            <span className="celda-secundaria">
                              Matrícula {estudiante.matricula}
                            </span>
                          </td>
                          <td data-label="Cuat. / Semana">
                            {estudiante.cuatrimestreIngreso}.º / semana{' '}
                            {estudiante.semanaActual}
                          </td>
                          <td data-label="Bachillerato">
                            {estudiante.bachilleratoProcedencia}
                          </td>
                          <td data-label="Distancia">
                            {formatoNumero(estudiante.distanciaCampusKm)} km
                          </td>
                          <td data-label="Tutor">{tutor?.nombre ?? 'Sin tutor'}</td>
                          <td data-label="Asignar tutor">
                            {tutores.length === 0 ? (
                              <span className="texto-suave texto-pequeno">
                                Sin tutores disponibles
                              </span>
                            ) : (
                              <AsignacionTutor
                                estudiante={estudiante}
                                tutores={tutores}
                                onAsignado={alAsignar}
                              />
                            )}
                          </td>
                          <td data-label="Acciones" className="celda-accion">
                            <button
                              type="button"
                              className="boton boton-fantasma boton-pequeno"
                              onClick={() => iniciarEdicion(estudiante)}
                            >
                              Editar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
