import type { AlertaRiesgo } from '../../domain/entities/alertaRiesgo';
import type { Estudiante } from '../../domain/entities/estudiante';
import type { HistorialGeneracional } from '../../domain/entities/historialGeneracional';
import type { IntervencionTutoria } from '../../domain/entities/intervencionTutoria';
import type { SeguimientoAcademico } from '../../domain/entities/seguimientoAcademico';
import type { Usuario } from '../../domain/entities/usuario';
import { ErrorNoEncontrado } from '../../domain/errors';
import type {
  RepositorioAlertas,
  RepositorioAutenticacion,
  RepositorioEstudiantes,
  RepositorioHistorial,
  RepositorioIntervenciones,
  RepositorioSeguimientos,
  RepositorioUsuarios,
  SesionPort,
} from '../../application/ports/repositorios';
import type { UsuarioMock } from './datosIniciales';
import {
  guardarEstado,
  guardarSesionId,
  leerSesionId,
  limpiarSesionId,
  obtenerEstado,
  pausaSimulada,
} from './almacenLocal';

export interface RepositoriosMock {
  sesion: SesionPort;
  autenticacion: RepositorioAutenticacion;
  usuarios: RepositorioUsuarios;
  estudiantes: RepositorioEstudiantes;
  seguimientos: RepositorioSeguimientos;
  alertas: RepositorioAlertas;
  intervenciones: RepositorioIntervenciones;
  historial: RepositorioHistorial;
}

const aUsuarioPublico = (usuario: UsuarioMock): Usuario => ({
  id: usuario.id,
  nombre: usuario.nombre,
  correo: usuario.correo,
  rol: usuario.rol,
});

const normalizarCorreo = (correo: string): string => correo.trim().toLowerCase();

/** Implementación de todos los puertos sobre un almacén localStorage. */
export function crearRepositoriosMock(): RepositoriosMock {
  const sesion: SesionPort = {
    async guardar(usuario: Usuario): Promise<void> {
      await pausaSimulada();
      guardarSesionId(usuario.id);
    },

    async obtener(): Promise<Usuario | null> {
      await pausaSimulada(150, 250);
      const usuarioId = leerSesionId();
      if (!usuarioId) return null;
      const usuario = obtenerEstado().usuarios.find((item) => item.id === usuarioId);
      if (!usuario) {
        limpiarSesionId();
        return null;
      }
      return aUsuarioPublico(usuario);
    },

    async limpiar(): Promise<void> {
      await pausaSimulada(150, 250);
      limpiarSesionId();
    },
  };

  const autenticacion: RepositorioAutenticacion = {
    async verificarCredenciales(correo: string, password: string): Promise<Usuario | null> {
      await pausaSimulada();
      const estado = obtenerEstado();
      const usuario = estado.usuarios.find(
        (item) =>
          normalizarCorreo(item.correo) === normalizarCorreo(correo) &&
          item.password === password,
      );
      return usuario ? aUsuarioPublico(usuario) : null;
    },
  };

  const usuarios: RepositorioUsuarios = {
    async buscarPorId(id: string): Promise<Usuario | null> {
      await pausaSimulada(150, 300);
      const usuario = obtenerEstado().usuarios.find((item) => item.id === id);
      return usuario ? aUsuarioPublico(usuario) : null;
    },

    async listarTutores(): Promise<Usuario[]> {
      await pausaSimulada(150, 300);
      return obtenerEstado()
        .usuarios.filter((usuario) => usuario.rol === 'tutor')
        .map(aUsuarioPublico);
    },
  };

  const estudiantes: RepositorioEstudiantes = {
    async listar(): Promise<Estudiante[]> {
      await pausaSimulada();
      return obtenerEstado().estudiantes.map((estudiante) => ({ ...estudiante }));
    },

    async buscarPorId(id: string): Promise<Estudiante | null> {
      await pausaSimulada(150, 300);
      const estudiante = obtenerEstado().estudiantes.find((item) => item.id === id);
      return estudiante ? { ...estudiante } : null;
    },

    async listarPorTutor(tutorId: string): Promise<Estudiante[]> {
      await pausaSimulada();
      return obtenerEstado()
        .estudiantes.filter((estudiante) => estudiante.tutorId === tutorId)
        .map((estudiante) => ({ ...estudiante }));
    },

    async crear(estudiante: Estudiante): Promise<Estudiante> {
      await pausaSimulada();
      const estado = obtenerEstado();
      const nuevo = { ...estudiante };
      guardarEstado({ ...estado, estudiantes: [...estado.estudiantes, nuevo] });
      return { ...nuevo };
    },

    async actualizar(estudiante: Estudiante): Promise<Estudiante> {
      await pausaSimulada();
      const estado = obtenerEstado();
      const indice = estado.estudiantes.findIndex((item) => item.id === estudiante.id);
      if (indice < 0) {
        throw new ErrorNoEncontrado('No se encontró el estudiante que deseas actualizar.');
      }

      const actualizado = { ...estudiante };
      const siguientes = [...estado.estudiantes];
      siguientes[indice] = actualizado;
      guardarEstado({ ...estado, estudiantes: siguientes });
      return { ...actualizado };
    },

    async existeMatricula(matricula: string, exceptoId?: string): Promise<boolean> {
      await pausaSimulada(150, 300);
      const objetivo = matricula.trim().toLowerCase();
      return obtenerEstado().estudiantes.some(
        (estudiante) =>
          estudiante.id !== exceptoId &&
          estudiante.matricula.trim().toLowerCase() === objetivo,
      );
    },
  };

  const seguimientos: RepositorioSeguimientos = {
    async obtenerUltimoPorEstudiante(
      estudianteId: string,
    ): Promise<SeguimientoAcademico | null> {
      await pausaSimulada(150, 300);
      const registros = obtenerEstado().seguimientos.filter(
        (seguimiento) => seguimiento.estudianteId === estudianteId,
      );
      if (registros.length === 0) return null;
      const ultimo = registros.reduce((masReciente, actual) =>
        actual.ultimaActualizacion > masReciente.ultimaActualizacion ? actual : masReciente,
      );
      return { ...ultimo };
    },

    async guardar(seguimiento: SeguimientoAcademico): Promise<SeguimientoAcademico> {
      await pausaSimulada();
      const estado = obtenerEstado();
      const nuevo = { ...seguimiento };
      guardarEstado({ ...estado, seguimientos: [...estado.seguimientos, nuevo] });
      return { ...nuevo };
    },
  };

  const alertas: RepositorioAlertas = {
    async listar(): Promise<AlertaRiesgo[]> {
      await pausaSimulada();
      return obtenerEstado().alertas.map((alerta) => ({
        ...alerta,
        factoresExplicativos: [...alerta.factoresExplicativos],
      }));
    },

    async buscarPorId(id: string): Promise<AlertaRiesgo | null> {
      await pausaSimulada(150, 300);
      const alerta = obtenerEstado().alertas.find((item) => item.id === id);
      return alerta
        ? { ...alerta, factoresExplicativos: [...alerta.factoresExplicativos] }
        : null;
    },

    async obtenerMasRecientePorEstudiante(
      estudianteId: string,
    ): Promise<AlertaRiesgo | null> {
      await pausaSimulada(150, 300);
      const registros = obtenerEstado().alertas.filter(
        (alerta) => alerta.estudianteId === estudianteId,
      );
      if (registros.length === 0) return null;
      const ultima = registros.reduce((masReciente, actual) =>
        actual.fechaGeneracion > masReciente.fechaGeneracion ? actual : masReciente,
      );
      return { ...ultima, factoresExplicativos: [...ultima.factoresExplicativos] };
    },

    async crear(alerta: AlertaRiesgo): Promise<AlertaRiesgo> {
      await pausaSimulada();
      const estado = obtenerEstado();
      const nueva = { ...alerta, factoresExplicativos: [...alerta.factoresExplicativos] };
      guardarEstado({ ...estado, alertas: [...estado.alertas, nueva] });
      return { ...nueva, factoresExplicativos: [...nueva.factoresExplicativos] };
    },

    async actualizar(alerta: AlertaRiesgo): Promise<AlertaRiesgo> {
      await pausaSimulada();
      const estado = obtenerEstado();
      const indice = estado.alertas.findIndex((item) => item.id === alerta.id);
      if (indice < 0) {
        throw new ErrorNoEncontrado('No se encontró la alerta que deseas actualizar.');
      }

      const actualizada = {
        ...alerta,
        factoresExplicativos: [...alerta.factoresExplicativos],
      };
      const siguientes = [...estado.alertas];
      siguientes[indice] = actualizada;
      guardarEstado({ ...estado, alertas: siguientes });
      return { ...actualizada, factoresExplicativos: [...actualizada.factoresExplicativos] };
    },
  };

  const intervenciones: RepositorioIntervenciones = {
    async listarPorEstudiante(estudianteId: string): Promise<IntervencionTutoria[]> {
      await pausaSimulada();
      return obtenerEstado()
        .intervenciones.filter(
          (intervencion) => intervencion.estudianteId === estudianteId,
        )
        .map((intervencion) => ({ ...intervencion }));
    },

    async listarPorAlerta(alertaId: string): Promise<IntervencionTutoria[]> {
      await pausaSimulada(150, 300);
      return obtenerEstado()
        .intervenciones.filter((intervencion) => intervencion.alertaId === alertaId)
        .map((intervencion) => ({ ...intervencion }));
    },

    async crear(intervencion: IntervencionTutoria): Promise<IntervencionTutoria> {
      await pausaSimulada();
      const estado = obtenerEstado();
      const nueva = { ...intervencion };
      guardarEstado({
        ...estado,
        intervenciones: [...estado.intervenciones, nueva],
      });
      return { ...nueva };
    },
  };

  const historial: RepositorioHistorial = {
    async listar(): Promise<HistorialGeneracional[]> {
      await pausaSimulada(150, 300);
      return obtenerEstado()
        .historial.map((registro) => ({ ...registro }))
        .sort(
          (a, b) =>
            a.generacion - b.generacion ||
            a.cuatrimestre - b.cuatrimestre ||
            a.bachilleratoProcedencia.localeCompare(b.bachilleratoProcedencia, 'es'),
        );
    },
  };

  return {
    sesion,
    autenticacion,
    usuarios,
    estudiantes,
    seguimientos,
    alertas,
    intervenciones,
    historial,
  };
}
