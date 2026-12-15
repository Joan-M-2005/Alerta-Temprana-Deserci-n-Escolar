import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  acciones,
  CREDENCIALES_DEMO,
  ES_MODO_MOCK,
  erroresPorCampo,
  mensajeError,
} from '../../infrastructure/composition';
import { AvisoError } from '../components/Estados';
import { useSesion } from '../context/SesionContext';
import { etiquetaRol, rutaPorRol } from '../utils/formato';

type ErroresCampos = Record<string, string>;

export function LoginPage() {
  const { usuario, iniciarSesion } = useSesion();
  const navigate = useNavigate();

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [errores, setErrores] = useState<ErroresCampos>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<string | null>(null);

  if (usuario) {
    return <Navigate to={rutaPorRol[usuario.rol]} replace />;
  }

  const entrar = async (datos: { correo: string; password: string }, claveBoton = 'form') => {
    setEnviando(claveBoton);
    setErrores({});
    setErrorGeneral(null);
    try {
      const autenticado = await acciones.acceso.login(datos);
      iniciarSesion(autenticado);
      navigate(rutaPorRol[autenticado.rol], { replace: true });
    } catch (error) {
      setErrores(erroresPorCampo(error));
      setErrorGeneral(mensajeError(error));
    } finally {
      setEnviando(null);
    }
  };

  const enviarFormulario = (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    void entrar({ correo, password });
  };

  const entrarDemo = (credencial: (typeof CREDENCIALES_DEMO)[number]) => {
    setCorreo(credencial.correo);
    setPassword(credencial.password);
    void entrar(
      { correo: credencial.correo, password: credencial.password },
      credencial.rol,
    );
  };

  return (
    <div className="login-pagina">
      <div className="login-tarjeta">
        <div className="login-logo" aria-hidden="true">
          SAT
        </div>
        <h1>Alerta Temprana de Deserción</h1>
        <p className="login-subtitulo">
          Inicia sesión con tu cuenta institucional para acceder a tu panel.
        </p>

        {errorGeneral ? <AvisoError mensaje={errorGeneral} /> : null}

        <form onSubmit={enviarFormulario} noValidate>
          <div className={`campo${errores.correo ? ' campo-con-error' : ''}`}>
            <label htmlFor="correo">Correo electrónico</label>
            <input
              id="correo"
              type="email"
              autoComplete="username"
              placeholder="nombre@institucion.edu.mx"
              value={correo}
              onChange={(evento) => setCorreo(evento.target.value)}
              aria-invalid={Boolean(errores.correo)}
              aria-describedby={errores.correo ? 'error-correo' : undefined}
            />
            {errores.correo ? (
              <span className="campo-error-texto" id="error-correo">
                {errores.correo}
              </span>
            ) : null}
          </div>

          <div className={`campo${errores.password ? ' campo-con-error' : ''}`}>
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Tu contraseña"
              value={password}
              onChange={(evento) => setPassword(evento.target.value)}
              aria-invalid={Boolean(errores.password)}
              aria-describedby={errores.password ? 'error-password' : undefined}
            />
            {errores.password ? (
              <span className="campo-error-texto" id="error-password">
                {errores.password}
              </span>
            ) : null}
          </div>

          <button
            type="submit"
            className="boton boton-primario boton-bloque"
            disabled={enviando !== null}
          >
            {enviando === 'form' ? 'Entrando…' : 'Iniciar sesión'}
          </button>
        </form>

        {ES_MODO_MOCK ? (
          <div className="login-demo">
            <p>
              Modo de demostración: entra con un clic según el rol que quieras revisar.
            </p>
            <div className="login-demo-botones">
              {CREDENCIALES_DEMO.map((credencial) => (
                <button
                  key={credencial.rol}
                  type="button"
                  className="boton boton-suave boton-rol"
                  onClick={() => entrarDemo(credencial)}
                  disabled={enviando !== null}
                >
                  <span>{etiquetaRol[credencial.rol]}</span>
                  <small>{credencial.nombre}</small>
                  <small>{enviando === credencial.rol ? 'Entrando…' : 'Entrar'}</small>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <p className="login-pie">
          El sistema nunca etiqueta a los estudiantes y no cuenta con opciones de baja
          académica. Solo detecta riesgos y registra apoyos.
        </p>
      </div>
    </div>
  );
}
