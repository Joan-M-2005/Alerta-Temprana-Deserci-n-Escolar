import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calcularComparativaHistorica,
  evaluarRiesgo,
  UMBRAL_PUNTAJE_ALERTA,
} from '../src/domain/rules/evaluadorRiesgo.js';
import type { Estudiante } from '../src/domain/entities/estudiante.js';
import type { HistorialGeneracional } from '../src/domain/entities/historialGeneracional.js';
import type { SeguimientoAcademico } from '../src/domain/entities/seguimientoAcademico.js';

const estudianteBase: Estudiante = {
  id: '111111111111111111111111',
  matricula: '2024-A001',
  nombreCompleto: 'Ana Alumna',
  cuatrimestreIngreso: 1,
  semanaActual: 3,
  bachilleratoProcedencia: 'Bachillerato Central',
  distanciaCampusKm: 35,
  tutorId: 'aaaaaaaaaaaaaaaaaaaaaaaa',
};

const seguimiento = (
  cambios: Partial<SeguimientoAcademico> = {},
): SeguimientoAcademico => ({
  id: 'seg-1',
  estudianteId: estudianteBase.id,
  porcentajeAsistencia: 95,
  parcialesReprobados: 0,
  semanasSinEntregasConsecutivas: 0,
  entregasTotalesPorcentaje: 95,
  ultimaActualizacion: '2026-01-09T09:00:00.000Z',
  ...cambios,
});

const historial: HistorialGeneracional[] = [
  {
    id: 'h1',
    generacion: 2021,
    cuatrimestre: 1,
    bachilleratoProcedencia: 'Bachillerato Central',
    tasaDesercionHistorica: 42,
    umbralDistanciaCriticaKm: 20,
  },
  {
    id: 'h2',
    generacion: 2025,
    cuatrimestre: 1,
    bachilleratoProcedencia: 'Bachillerato Central',
    tasaDesercionHistorica: 38,
    umbralDistanciaCriticaKm: 20,
  },
  {
    id: 'h3',
    generacion: 2025,
    cuatrimestre: 9,
    bachilleratoProcedencia: 'Otro Bachillerato',
    tasaDesercionHistorica: 10,
    umbralDistanciaCriticaKm: 20,
  },
];

describe('evaluarRiesgo (regla proposicional)', () => {
  it('no activa la regla con desempeño saludable', () => {
    const resultado = evaluarRiesgo({
      estudiante: { ...estudianteBase, distanciaCampusKm: 2 },
      seguimiento: seguimiento(),
      historial,
    });

    assert.equal(resultado.reglaProposicionalActiva, false);
    assert.equal(resultado.condiciones.asistenciaBaja, false);
    assert.equal(resultado.condiciones.parcialesReprobados, false);
    assert.equal(resultado.condiciones.semanasSinEntregas, false);
    assert.equal(resultado.nivelRiesgo, 'bajo');
  });

  it('activa la regla cuando P y Q se cumplen', () => {
    const resultado = evaluarRiesgo({
      estudiante: estudianteBase,
      seguimiento: seguimiento({ porcentajeAsistencia: 60, parcialesReprobados: 3 }),
      historial,
    });

    assert.equal(resultado.condiciones.asistenciaBaja, true);
    assert.equal(resultado.condiciones.parcialesReprobados, true);
    assert.equal(resultado.reglaProposicionalActiva, true);
  });

  it('no activa la regla si solo se cumple P (asistencia baja)', () => {
    const resultado = evaluarRiesgo({
      estudiante: estudianteBase,
      seguimiento: seguimiento({ porcentajeAsistencia: 60, parcialesReprobados: 1 }),
      historial,
    });

    assert.equal(resultado.condiciones.asistenciaBaja, true);
    assert.equal(resultado.condiciones.parcialesReprobados, false);
    assert.equal(resultado.reglaProposicionalActiva, false);
  });

  it('activa la regla por R (3 semanas sin entregas) aunque P y Q no apliquen', () => {
    const resultado = evaluarRiesgo({
      estudiante: estudianteBase,
      seguimiento: seguimiento({
        porcentajeAsistencia: 90,
        parcialesReprobados: 0,
        semanasSinEntregasConsecutivas: 3,
      }),
      historial,
    });

    assert.equal(resultado.condiciones.semanasSinEntregas, true);
    assert.equal(resultado.reglaProposicionalActiva, true);
  });

  it('genera nivel alto y puntaje suficiente para alerta en un caso crítico', () => {
    const resultado = evaluarRiesgo({
      estudiante: {
        ...estudianteBase,
        cuatrimestreIngreso: 1,
        distanciaCampusKm: 90,
      },
      seguimiento: seguimiento({
        porcentajeAsistencia: 30,
        parcialesReprobados: 5,
        semanasSinEntregasConsecutivas: 6,
        entregasTotalesPorcentaje: 20,
      }),
      historial,
    });

    assert.equal(resultado.reglaProposicionalActiva, true);
    assert.equal(resultado.nivelRiesgo, 'alto');
    assert.ok(resultado.puntajeRiesgo >= UMBRAL_PUNTAJE_ALERTA);
    assert.ok(resultado.factoresExplicativos.some((factor) => factor.includes('regla crítica')));
  });
});

describe('calcularComparativaHistorica', () => {
  it('prioriza la coincidencia exacta de bachillerato y cuatrimestre', () => {
    const comparativa = calcularComparativaHistorica(estudianteBase, historial);

    assert.equal(comparativa.registrosConsiderados, 2);
    assert.equal(comparativa.tasaDesercionBachillerato, 40);
    assert.deepEqual(comparativa.generaciones, [2021, 2025]);
  });

  it('cae al promedio institucional cuando no hay coincidencias', () => {
    const estudiante = {
      ...estudianteBase,
      bachilleratoProcedencia: 'Bachillerato Inexistente',
    };
    const comparativa = calcularComparativaHistorica(estudiante, historial);

    assert.equal(comparativa.registrosConsiderados, historial.length);
    assert.equal(
      comparativa.tasaDesercionBachillerato,
      comparativa.tasaDesercionPromedioInstitucional,
    );
  });
});
