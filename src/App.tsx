import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { RolUsuario } from './infrastructure/composition';
import { PantallaCargando } from './presentation/components/Estados';
import { SesionProvider, useSesion } from './presentation/context/SesionContext';
import { AppLayout } from './presentation/layout/AppLayout';
import { CoordinadorPage } from './presentation/pages/CoordinadorPage';
import { DocentePage } from './presentation/pages/DocentePage';
import { EstudiantesPage } from './presentation/pages/EstudiantesPage';
import { LoginPage } from './presentation/pages/LoginPage';
import { TutorPage } from './presentation/pages/TutorPage';
import { rutaPorRol } from './presentation/utils/formato';

/**
 * Bloquea las rutas privadas: sin sesión redirige a /login y, si el rol no
 * corresponde, devuelve al usuario a su propia vista.
 */
function RutaProtegida({ roles }: { roles: RolUsuario[] }) {
  const { usuario, cargando } = useSesion();

  if (cargando) {
    return <PantallaCargando mensaje="Restaurando tu sesión…" />;
  }
  if (!usuario) {
    return <Navigate to="/login" replace />;
  }
  if (!roles.includes(usuario.rol)) {
    return <Navigate to={rutaPorRol[usuario.rol]} replace />;
  }
  return <AppLayout />;
}

function Inicio() {
  const { usuario, cargando } = useSesion();

  if (cargando) {
    return <PantallaCargando mensaje="Restaurando tu sesión…" />;
  }
  if (!usuario) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={rutaPorRol[usuario.rol]} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <SesionProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<RutaProtegida roles={['tutor']} />}>
            <Route path="/tutor" element={<TutorPage />} />
          </Route>

          <Route element={<RutaProtegida roles={['docente']} />}>
            <Route path="/docente" element={<DocentePage />} />
          </Route>

          <Route element={<RutaProtegida roles={['coordinador']} />}>
            <Route path="/coordinador" element={<CoordinadorPage />} />
            <Route path="/coordinador/estudiantes" element={<EstudiantesPage />} />
          </Route>

          <Route path="/" element={<Inicio />} />
          <Route path="*" element={<Inicio />} />
        </Routes>
      </SesionProvider>
    </BrowserRouter>
  );
}
