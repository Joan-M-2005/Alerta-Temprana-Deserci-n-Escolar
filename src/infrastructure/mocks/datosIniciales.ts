import type { AlertaRiesgo, EstadoAlerta } from '../../domain/entities/alertaRiesgo';
import type { Estudiante } from '../../domain/entities/estudiante';
import type { HistorialGeneracional } from '../../domain/entities/historialGeneracional';
import type { IntervencionTutoria } from '../../domain/entities/intervencionTutoria';
import type { SeguimientoAcademico } from '../../domain/entities/seguimientoAcademico';
import type { RolUsuario, Usuario } from '../../domain/entities/usuario';
import {
  GENERACIONES_HISTORICAS,
  evaluarRiesgo,
} from '../../domain/rules/evaluadorRiesgo';
import {
  crearAlertaDesdeEvaluacion,
  debeGenerarAlerta,
} from '../../application/use-cases/comun/alertas';

/** Usuario de los datos simulados. La contraseña solo existe en modo demo. */
export interface UsuarioMock extends Usuario {
  password: string;
}

export interface EstadoMock {
  version: number;
  usuarios: UsuarioMock[];
  estudiantes: Estudiante[];
  seguimientos: SeguimientoAcademico[];
  alertas: AlertaRiesgo[];
  intervenciones: IntervencionTutoria[];
  historial: HistorialGeneracional[];
}

export const VERSION_DATOS_MOCK = 1;

export interface CredencialDemo {
  rol: RolUsuario;
  nombre: string;
  correo: string;
  password: string;
}

/** Credenciales listas para entrar en modo mock (botones rápidos del login). */
export const CREDENCIALES_DEMO: readonly CredencialDemo[] = [
  {
    rol: 'tutor',
    nombre: 'Laura Méndez Ríos',
    correo: 'tutor@institucion.edu.mx',
    password: '123456',
  },
  {
    rol: 'docente',
    nombre: 'Jorge Ramírez Luna',
    correo: 'docente@institucion.edu.mx',
    password: '123456',
  },
  {
    rol: 'coordinador',
    nombre: 'Patricia Salinas Vega',
    correo: 'coordinador@institucion.edu.mx',
    password: '123456',
  },
] as const;

const PASSWORD_DEMO = '123456';

const USUARIOS_INICIALES: UsuarioMock[] = [
  {
    id: 'u-tutor-1',
    nombre: 'Laura Méndez Ríos',
    correo: 'tutor@institucion.edu.mx',
    rol: 'tutor',
    password: PASSWORD_DEMO,
  },
  {
    id: 'u-tutor-2',
    nombre: 'Carlos Ortega Salas',
    correo: 'carlos.ortega@institucion.edu.mx',
    rol: 'tutor',
    password: PASSWORD_DEMO,
  },
  {
    id: 'u-docente-1',
    nombre: 'Jorge Ramírez Luna',
    correo: 'docente@institucion.edu.mx',
    rol: 'docente',
    password: PASSWORD_DEMO,
  },
  {
    id: 'u-coordinador-1',
    nombre: 'Patricia Salinas Vega',
    correo: 'coordinador@institucion.edu.mx',
    rol: 'coordinador',
    password: PASSWORD_DEMO,
  },
];

const ESTUDIANTES_INICIALES: Estudiante[] = [
  {
    id: 'e-001',
    matricula: '20261045',
    nombreCompleto: 'Ana Sofía Hernández Cruz',
    cuatrimestreIngreso: 2,
    semanaActual: 5,
    bachilleratoProcedencia: 'CBTis',
    distanciaCampusKm: 32,
    tutorId: 'u-tutor-1',
  },
  {
    id: 'e-002',
    matricula: '20261046',
    nombreCompleto: 'Luis Ángel Martínez Pérez',
    cuatrimestreIngreso: 1,
    semanaActual: 4,
    bachilleratoProcedencia: 'CECyTEG',
    distanciaCampusKm: 26,
    tutorId: 'u-tutor-1',
  },
  {
    id: 'e-003',
    matricula: '20261047',
    nombreCompleto: 'María Fernanda López Ortiz',
    cuatrimestreIngreso: 4,
    semanaActual: 6,
    bachilleratoProcedencia: 'SABES',
    distanciaCampusKm: 25,
    tutorId: 'u-tutor-1',
  },
  {
    id: 'e-004',
    matricula: '20261048',
    nombreCompleto: 'Diego Ramírez Santos',
    cuatrimestreIngreso: 3,
    semanaActual: 3,
    bachilleratoProcedencia: 'CBTis',
    distanciaCampusKm: 12,
    tutorId: 'u-tutor-1',
  },
  {
    id: 'e-005',
    matricula: '20261049',
    nombreCompleto: 'Valeria Torres Núñez',
    cuatrimestreIngreso: 5,
    semanaActual: 6,
    bachilleratoProcedencia: 'CECyTEG',
    distanciaCampusKm: 8,
    tutorId: 'u-tutor-2',
  },
  {
    id: 'e-006',
    matricula: '20261050',
    nombreCompleto: 'Emiliano Cruz Delgado',
    cuatrimestreIngreso: 6,
    semanaActual: 6,
    bachilleratoProcedencia: 'SABES',
    distanciaCampusKm: 15,
    tutorId: 'u-tutor-2',
  },
  {
    id: 'e-007',
    matricula: '20261051',
    nombreCompleto: 'Camila Flores Ibarra',
    cuatrimestreIngreso: 2,
    semanaActual: 5,
    bachilleratoProcedencia: 'CBTis',
    distanciaCampusKm: 38,
    tutorId: 'u-tutor-2',
  },
  {
    id: 'e-008',
    matricula: '20261052',
    nombreCompleto: 'Santiago Ruiz Mendoza',
    cuatrimestreIngreso: 4,
    semanaActual: 4,
    bachilleratoProcedencia: 'CECyTEG',
    distanciaCampusKm: 10,
    tutorId: 'u-tutor-1',
  },
  {
    id: 'e-009',
    matricula: '20261053',
    nombreCompleto: 'Regina Aguilar Peña',
    cuatrimestreIngreso: 1,
    semanaActual: 2,
    bachilleratoProcedencia: 'CECyTEG',
    distanciaCampusKm: 5,
    tutorId: 'u-tutor-1',
  },
];

const haceDias = (dias: number): string =>
  new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();

interface SeguimientoSemilla {
  estudianteId: string;
  porcentajeAsistencia: number;
  parcialesReprobados: number;
  semanasSinEntregasConsecutivas: number;
  entregasTotalesPorcentaje: number;
  diasAtras: number;
}

const SEGUIMIENTOS_SEMILLA: SeguimientoSemilla[] = [
  {
    estudianteId: 'e-001',
    porcentajeAsistencia: 62,
    parcialesReprobados: 3,
    semanasSinEntregasConsecutivas: 4,
    entregasTotalesPorcentaje: 45,
    diasAtras: 1,
  },
  {
    estudianteId: 'e-002',
    porcentajeAsistencia: 68,
    parcialesReprobados: 2,
    semanasSinEntregasConsecutivas: 3,
    entregasTotalesPorcentaje: 55,
    diasAtras: 2,
  },
  {
    estudianteId: 'e-003',
    porcentajeAsistencia: 68,
    parcialesReprobados: 2,
    semanasSinEntregasConsecutivas: 1,
    entregasTotalesPorcentaje: 70,
    diasAtras: 3,
  },
  {
    estudianteId: 'e-004',
    porcentajeAsistencia: 66,
    parcialesReprobados: 2,
    semanasSinEntregasConsecutivas: 0,
    entregasTotalesPorcentaje: 80,
    diasAtras: 1,
  },
  {
    estudianteId: 'e-005',
    porcentajeAsistencia: 92,
    parcialesReprobados: 0,
    semanasSinEntregasConsecutivas: 1,
    entregasTotalesPorcentaje: 88,
    diasAtras: 4,
  },
  {
    estudianteId: 'e-006',
    porcentajeAsistencia: 88,
    parcialesReprobados: 0,
    semanasSinEntregasConsecutivas: 0,
    entregasTotalesPorcentaje: 90,
    diasAtras: 5,
  },
  {
    estudianteId: 'e-007',
    porcentajeAsistencia: 59,
    parcialesReprobados: 2,
    semanasSinEntregasConsecutivas: 5,
    entregasTotalesPorcentaje: 35,
    diasAtras: 1,
  },
  {
    estudianteId: 'e-008',
    porcentajeAsistencia: 90,
    parcialesReprobados: 0,
    semanasSinEntregasConsecutivas: 3,
    entregasTotalesPorcentaje: 74,
    diasAtras: 6,
  },
  {
    estudianteId: 'e-009',
    porcentajeAsistencia: 96,
    parcialesReprobados: 0,
    semanasSinEntregasConsecutivas: 0,
    entregasTotalesPorcentaje: 95,
    diasAtras: 2,
  },
];

const ESTADOS_ALERTA_INICIALES: Record<string, EstadoAlerta> = {
  'e-001': 'pendiente',
  'e-002': 'en_seguimiento',
  'e-003': 'pendiente',
  'e-004': 'en_seguimiento',
  'e-007': 'pendiente',
  'e-008': 'atendida',
};

interface BachilleratoConfig {
  slug: string;
  tasaBase: number;
  umbralDistanciaKm: number;
}

const BACHILLERATOS_HISTORIAL: Record<string, BachilleratoConfig> = {
  CECyTEG: { slug: 'cecyteg', tasaBase: 14, umbralDistanciaKm: 18 },
  CBTis: { slug: 'cbtis', tasaBase: 26, umbralDistanciaKm: 22 },
  SABES: { slug: 'sabes', tasaBase: 20, umbralDistanciaKm: 25 },
};

const AJUSTE_POR_GENERACION: Record<number, number> = {
  2021: 4,
  2022: 2,
  2023: 0,
  2024: -1,
  2025: -3,
};

const limitar = (valor: number, minimo: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, valor));

const redondear2 = (valor: number): number => Math.round(valor * 100) / 100;

/** 5 generaciones previas (2021-2025) por cuatrimestre y bachillerato. */
export function crearHistorialGeneracional(): HistorialGeneracional[] {
  const registros: HistorialGeneracional[] = [];

  for (const generacion of GENERACIONES_HISTORICAS) {
    for (let cuatrimestre = 1; cuatrimestre <= 10; cuatrimestre += 1) {
      for (const [bachillerato, config] of Object.entries(BACHILLERATOS_HISTORIAL)) {
        const ajusteCuatrimestre =
          cuatrimestre <= 3 ? (4 - cuatrimestre) * 1.5 : -(cuatrimestre - 3) * 0.4;
        const ajusteAlternado = cuatrimestre % 2 === 0 ? 0.6 : 0;
        const tasa = limitar(
          config.tasaBase +
            (AJUSTE_POR_GENERACION[generacion] ?? 0) +
            ajusteCuatrimestre +
            ajusteAlternado,
          6,
          42,
        );

        registros.push({
          id: `hist-${generacion}-${cuatrimestre}-${config.slug}`,
          generacion,
          cuatrimestre,
          bachilleratoProcedencia: bachillerato,
          tasaDesercionHistorica: redondear2(tasa),
          umbralDistanciaCriticaKm: config.umbralDistanciaKm,
        });
      }
    }
  }

  return registros;
}

const construirSeguimientos = (): SeguimientoAcademico[] =>
  SEGUIMIENTOS_SEMILLA.map((semilla, indice) => ({
    id: `seg-${String(indice + 1).padStart(3, '0')}`,
    estudianteId: semilla.estudianteId,
    porcentajeAsistencia: semilla.porcentajeAsistencia,
    parcialesReprobados: semilla.parcialesReprobados,
    semanasSinEntregasConsecutivas: semilla.semanasSinEntregasConsecutivas,
    entregasTotalesPorcentaje: semilla.entregasTotalesPorcentaje,
    ultimaActualizacion: haceDias(semilla.diasAtras),
  }));

const construirAlertas = (
  estudiantes: Estudiante[],
  seguimientos: SeguimientoAcademico[],
  historial: HistorialGeneracional[],
): AlertaRiesgo[] => {
  const alertas: AlertaRiesgo[] = [];

  for (const seguimiento of seguimientos) {
    const estudiante = estudiantes.find((item) => item.id === seguimiento.estudianteId);
    if (!estudiante) continue;

    const evaluacion = evaluarRiesgo({ estudiante, seguimiento, historial });
    if (!debeGenerarAlerta(evaluacion)) continue;

    alertas.push(
      crearAlertaDesdeEvaluacion(
        estudiante,
        evaluacion,
        `alerta-${estudiante.id}`,
        seguimiento.ultimaActualizacion,
        ESTADOS_ALERTA_INICIALES[estudiante.id] ?? 'pendiente',
      ),
    );
  }

  return alertas;
};

const construirIntervenciones = (): IntervencionTutoria[] => [
  {
    id: 'int-001',
    alertaId: 'alerta-e-002',
    estudianteId: 'e-002',
    tutorId: 'u-tutor-1',
    tipoApoyo: 'Asesoría Académica',
    acuerdos:
      'Se acordó un plan de estudio semanal y asesoría de matemáticas los martes y jueves.',
    fechaRegistro: haceDias(2),
  },
  {
    id: 'int-002',
    alertaId: 'alerta-e-008',
    estudianteId: 'e-008',
    tutorId: 'u-tutor-1',
    tipoApoyo: 'Entrevista Individual',
    acuerdos:
      'El estudiante se comprometió a entregar las tareas pendientes y a avisar si vuelve a faltar.',
    fechaRegistro: haceDias(8),
  },
  {
    id: 'int-003',
    alertaId: 'alerta-e-004',
    estudianteId: 'e-004',
    tutorId: 'u-tutor-1',
    tipoApoyo: 'Contacto Familiar',
    acuerdos:
      'Se habló con la madre del estudiante para apoyar la asistencia y el cumplimiento de entregas.',
    fechaRegistro: haceDias(1),
  },
];

/** Construye el estado inicial completo de los datos de prueba. */
export function crearEstadoInicial(): EstadoMock {
  const historial = crearHistorialGeneracional();
  const seguimientos = construirSeguimientos();
  const alertas = construirAlertas(ESTUDIANTES_INICIALES, seguimientos, historial);

  return {
    version: VERSION_DATOS_MOCK,
    usuarios: USUARIOS_INICIALES.map((usuario) => ({ ...usuario })),
    estudiantes: ESTUDIANTES_INICIALES.map((estudiante) => ({ ...estudiante })),
    seguimientos,
    alertas,
    intervenciones: construirIntervenciones(),
    historial,
  };
}
