import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { acciones, type Usuario } from '../../infrastructure/composition';

interface ContextoSesion {
  usuario: Usuario | null;
  cargando: boolean;
  iniciarSesion: (usuario: Usuario) => void;
  cerrarSesion: () => Promise<void>;
  recargarSesion: () => Promise<void>;
}

const Contexto = createContext<ContextoSesion | null>(null);

/**
 * Mantiene la sesión del frontend. Al cargar consulta `obtenerSesionActual`
 * para restaurar la sesión guardada por el adaptador (mock o API).
 */
export function SesionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  const recargarSesion = useCallback(async () => {
    setCargando(true);
    try {
      const sesion = await acciones.acceso.obtenerSesionActual();
      setUsuario(sesion);
    } catch {
      setUsuario(null);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void recargarSesion();
  }, [recargarSesion]);

  const iniciarSesion = useCallback((nuevo: Usuario) => {
    setUsuario(nuevo);
  }, []);

  const cerrarSesion = useCallback(async () => {
    try {
      await acciones.acceso.cerrarSesion();
    } finally {
      setUsuario(null);
    }
  }, []);

  const valor = useMemo<ContextoSesion>(
    () => ({ usuario, cargando, iniciarSesion, cerrarSesion, recargarSesion }),
    [usuario, cargando, iniciarSesion, cerrarSesion, recargarSesion],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSesion(): ContextoSesion {
  const contexto = useContext(Contexto);
  if (!contexto) {
    throw new Error('useSesion debe utilizarse dentro de <SesionProvider>.');
  }
  return contexto;
}
