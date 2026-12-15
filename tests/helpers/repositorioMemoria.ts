import type {
  DatosNuevaAlerta,
  DatosNuevaIntervencion,
  DatosNuevoEstudiante,
  DatosNuevoSeguimiento,
  RepositorioSistema,
  UsuarioConCredenciales,
} from '../../server/src/controllers/repositorio.js';
import type { AlertaRiesgo } from '../../src/domain/entities/alertaRiesgo';
import type { Estudiante } from '../../src/domain/entities/estudiante';
import type { HistorialGeneracional } from '../../src/domain/entities/historialGeneracional';
import type { IntervencionTutoria } from '../../src/domain/entities/intervencionTutoria';
import type { SeguimientoAcademico } from '../../src/domain/entities/seguimientoAcademico';
import type { Usuario } from '../../src/domain/entities/usuario';

export const IDS = {
  tutorA: 'aaaaaaaaaaaaaaaaaaaaaaaa',
  tutorB: 'bbbbbbbbbbbbbbbbbbbbbbbb',
  docente: 'cccccccccccccccccccccccc',
  coordinador: 'dddddddddddddddddddddddd',
  estudianteA: '111111111111111111111111',
  estudianteB: '222222222222222222222222',
  alertaA: '333333333333333333333333',
} as const;

export const PASSWORD_DEMO = '123456';

/**
 * Hash bcrypt válido de `PASSWORD_DEMO` (coste 10).
 * Se define como constante para que la prueba no dependa de instalar bcrypt en la raíz.
 */
const HASH_DEMO = '$2a$10$U67KsJ/QJS6USfym3pSSPumzWFW3EYeTFBAjn1.wT5PKu6bpk66oa';

const ESTUDIANTE_A: Estudiante = {
  id: IDS.estudianteA,
  matricula: '2024-A001',
  nombreCompleto: 'Ana Alumna',
  cuatrimestreIngreso: 1,
  semanaActual: 3,
  bachilleratoProcedencia: 'Bachillerato Central',
  distanciaCampusKm: 35,
  tutorId: IDS.tutorA,
};

const ESTUDIANTE_B: Estudiante = {
  id: IDS.estudianteB,
  matricula: '2024-B002',
  nombreCompleto: 'Beto Becado',
  cuatrimestreIngreso: 5,
  semanaActual: 10,
  bachilleratoProcedencia: 'Bachillerato Norte',
  distanciaCampusKm: 8,
  tutorId: IDS.tutorB,
};

const ALERTA_A: AlertaRiesgo = {
  id: IDS.alertaA,
  estudianteId: IDS.estudianteA,
  estudianteNombre: ESTUDIANTE_A.nombreCompleto,
  matricula: ESTUDIANTE_A.matricula,
  cuatrimestreIngreso: ESTUDIANTE_A.cuatrimestreIngreso,
  puntajeRiesgo: 78,
  nivelRiesgo: 'alto',
  reglaProposicionalActiva: true,
  factoresExplicativos: ['Asistencia baja.'],
  estado: 'pendiente',
  fechaGeneracion: '2026-01-10T10:00:00.000Z',
};

const HISTORIAL: HistorialGeneracional[] = [
  {
    id: 'hist-1',
    generacion: 2021,
    cuatrimestre: 1,
    bachilleratoProcedencia: 'Bachillerato Central',
    tasaDesercionHistorica: 42,
    umbralDistanciaCriticaKm: 20,
  },
  {
    id: 'hist-2',
    generacion: 2025,
    cuatrimestre: 1,
    bachilleratoProcedencia: 'Bachillerato Central',
    tasaDesercionHistorica: 38,
    umbralDistanciaCriticaKm: 20,
  },
  {
    id: 'hist-3',
    generacion: 2025,
    cuatrimestre: 5,
    bachilleratoProcedencia: 'Bachillerato Norte',
    tasaDesercionHistorica: 12,
    umbralDistanciaCriticaKm: 20,
  },
];

export interface RepositorioMemoria extends RepositorioSistema {
  /** Acceso directo para verificar efectos internos en las pruebas. */
  estado: {
    estudiantes: Estudiante[];
    seguimientos: SeguimientoAcademico[];
    alertas: AlertaRiesgo[];
    intervenciones: IntervencionTutoria[];
  };
}

/** Repositorio en memoria para probar rutas y controladores sin MongoDB. */
export function crearRepositorioMemoria(): RepositorioMemoria {
  const usuarios: UsuarioConCredenciales[] = [
    {
      id: IDS.tutorA,
      nombre: 'Tutora Uno',
      correo: 'tutor.a@institucion.edu.mx',
      rol: 'tutor',
      passwordHash: HASH_DEMO,
    },
    {
      id: IDS.tutorB,
      nombre: 'Tutor Dos',
      correo: 'tutor.b@institucion.edu.mx',
      rol: 'tutor',
      passwordHash: HASH_DEMO,
    },
    {
      id: IDS.docente,
      nombre: 'Docente Demo',
      correo: 'docente@institucion.edu.mx',
      rol: 'docente',
      passwordHash: HASH_DEMO,
    },
    {
      id: IDS.coordinador,
      nombre: 'Coordinadora Demo',
      correo: 'coordinador@institucion.edu.mx',
      rol: 'coordinador',
      passwordHash: HASH_DEMO,
    },
  ];

  const estudiantes: Estudiante[] = [{ ...ESTUDIANTE_A }, { ...ESTUDIANTE_B }];
  const seguimientos: SeguimientoAcademico[] = [
    {
      id: 'seg-a-1',
      estudianteId: IDS.estudianteA,
      porcentajeAsistencia: 65,
      parcialesReprobados: 2,
      semanasSinEntregasConsecutivas: 1,
      entregasTotalesPorcentaje: 60,
      ultimaActualizacion: '2026-01-09T09:00:00.000Z',
    },
  ];
  const alertas: AlertaRiesgo[] = [{ ...ALERTA_A }];
  const intervenciones: IntervencionTutoria[] = [];

  let contador = 0;
  const nuevoId = (prefijo: string): string => {
    contador += 1;
    return `${prefijo}-${String(contador).padStart(24, '0')}`.slice(-24);
  };

  const sinCredenciales = ({ passwordHash: _hash, ...usuario }: UsuarioConCredenciales): Usuario => usuario;

  const repo: RepositorioMemoria = {
    estado: { estudiantes, seguimientos, alertas, intervenciones },

    usuarios: {
      async buscarPorId(id) {
        const usuario = usuarios.find((candidato) => candidato.id === id);
        return usuario ? sinCredenciales(usuario) : null;
      },

      async buscarPorCorreoConCredenciales(correo) {
        const usuario = usuarios.find((candidato) => candidato.correo === correo.toLowerCase());
        return usuario ?? null;
      },

      async listarTutores() {
        return usuarios.filter((usuario) => usuario.rol === 'tutor').map(sinCredenciales);
      },
    },

    estudiantes: {
      async listar() {
        return [...estudiantes];
      },

      async buscarPorId(id) {
        return estudiantes.find((estudiante) => estudiante.id === id) ?? null;
      },

      async buscarPorIdYTutor(id, tutorId) {
        return (
          estudiantes.find(
            (estudiante) => estudiante.id === id && estudiante.tutorId === tutorId,
          ) ?? null
        );
      },

      async listarPorTutor(tutorId) {
        return estudiantes.filter((estudiante) => estudiante.tutorId === tutorId);
      },

      async crear(datos: DatosNuevoEstudiante) {
        const estudiante: Estudiante = { id: nuevoId('e'), ...datos };
        estudiantes.push(estudiante);
        return estudiante;
      },

      async actualizar(id, datos: DatosNuevoEstudiante) {
        const indice = estudiantes.findIndex((estudiante) => estudiante.id === id);
        if (indice === -1) return null;
        const actualizado: Estudiante = { id, ...datos };
        estudiantes[indice] = actualizado;
        return actualizado;
      },

      async actualizarTutor(id, tutorId) {
        const estudiante = estudiantes.find((candidato) => candidato.id === id);
        if (!estudiante) return null;
        estudiante.tutorId = tutorId;
        return estudiante;
      },

      async existeMatricula(matricula, exceptoId) {
        return estudiantes.some(
          (estudiante) =>
            estudiante.id !== exceptoId &&
            estudiante.matricula.toLowerCase() === matricula.toLowerCase(),
        );
      },
    },

    seguimientos: {
      async obtenerUltimoPorEstudiante(estudianteId) {
        return (
          [...seguimientos]
            .filter((seguimiento) => seguimiento.estudianteId === estudianteId)
            .sort((a, b) => b.ultimaActualizacion.localeCompare(a.ultimaActualizacion))[0] ?? null
        );
      },

      async listarPorEstudiantes(estudianteIds) {
        return seguimientos.filter((seguimiento) =>
          estudianteIds.includes(seguimiento.estudianteId),
        );
      },

      async guardar(datos: DatosNuevoSeguimiento) {
        const seguimiento: SeguimientoAcademico = { id: nuevoId('s'), ...datos };
        seguimientos.push(seguimiento);
        return seguimiento;
      },
    },

    alertas: {
      async listar() {
        return [...alertas];
      },

      async listarPorEstudiantes(estudianteIds) {
        return alertas.filter((alerta) => estudianteIds.includes(alerta.estudianteId));
      },

      async buscarPorId(id) {
        return alertas.find((alerta) => alerta.id === id) ?? null;
      },

      async masRecientePorEstudiante(estudianteId) {
        return (
          [...alertas]
            .filter((alerta) => alerta.estudianteId === estudianteId)
            .sort((a, b) => b.fechaGeneracion.localeCompare(a.fechaGeneracion))[0] ?? null
        );
      },

      async crear(datos: DatosNuevaAlerta) {
        const alerta: AlertaRiesgo = { id: nuevoId('a'), ...datos };
        alertas.push(alerta);
        return alerta;
      },

      async actualizar(id, cambios) {
        const alerta = alertas.find((candidato) => candidato.id === id);
        if (!alerta) return null;
        Object.assign(alerta, cambios);
        return alerta;
      },
    },

    intervenciones: {
      async listarPorEstudiante(estudianteId) {
        return intervenciones.filter(
          (intervencion) => intervencion.estudianteId === estudianteId,
        );
      },

      async crear(datos: DatosNuevaIntervencion) {
        const intervencion: IntervencionTutoria = { id: nuevoId('i'), ...datos };
        intervenciones.push(intervencion);
        return intervencion;
      },
    },

    historial: {
      async listar() {
        return [...HISTORIAL];
      },
    },
  };

  return repo;
}
