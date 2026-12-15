import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import type { RolUsuario } from '../../infrastructure/composition';
import { useSesion } from '../context/SesionContext';
import { etiquetaRol } from '../utils/formato';

interface Enlace {
  to: string;
  etiqueta: string;
  exacto?: boolean;
}

const ENLACES_POR_ROL: Record<RolUsuario, Enlace[]> = {
  tutor: [{ to: '/tutor', etiqueta: 'Alertas tempranas', exacto: true }],
  docente: [{ to: '/docente', etiqueta: 'Captura académica', exacto: true }],
  coordinador: [
    { to: '/coordinador', etiqueta: 'Resumen general', exacto: true },
    { to: '/coordinador/estudiantes', etiqueta: 'Gestión de estudiantes' },
  ],
};

export function AppLayout() {
  const { usuario, cerrarSesion } = useSesion();
  const navigate = useNavigate();

  if (!usuario) return null;

  const salir = async () => {
    await cerrarSesion();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="app-marca">
            <span className="app-marca-icono" aria-hidden="true">
              SAT
            </span>
            <span>
              Alerta Temprana
              <small>Deserción escolar</small>
            </span>
          </div>

          <nav className="app-nav" aria-label="Navegación principal">
            {ENLACES_POR_ROL[usuario.rol].map((enlace) => (
              <NavLink
                key={enlace.to}
                to={enlace.to}
                end={enlace.exacto}
                className={({ isActive }) => `app-nav-enlace${isActive ? ' activo' : ''}`}
              >
                {enlace.etiqueta}
              </NavLink>
            ))}
          </nav>

          <div className="app-usuario">
            <div className="app-usuario-datos">
              <span className="app-usuario-nombre">{usuario.nombre}</span>
              <span className="app-usuario-rol">{etiquetaRol[usuario.rol]}</span>
            </div>
            <button type="button" className="boton boton-claro boton-pequeno" onClick={salir}>
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        <Outlet />
      </main>

      <footer className="app-pie">
        Sistema de Alerta Temprana de Deserción Escolar · Uso interno institucional
      </footer>
    </div>
  );
}
