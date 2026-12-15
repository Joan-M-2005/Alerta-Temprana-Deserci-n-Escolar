import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import { conectarBaseDatos, desconectarBaseDatos } from './connection.js';
import { UsuarioModel } from './models/Usuario.js';
import { EstudianteModel } from './models/Estudiante.js';
import { SeguimientoAcademicoModel } from './models/SeguimientoAcademico.js';
import { AlertaRiesgoModel } from './models/AlertaRiesgo.js';
import { IntervencionModel } from './models/Intervencion.js';
import { HistorialGeneracionalModel } from './models/HistorialGeneracional.js';

const PASSWORD_DEMO = '123456';
const GENERACIONES_HISTORICAS = [2021, 2022, 2023, 2024, 2025] as const;

interface UsuarioSeed {
  nombre: string;
  correo: string;
  rol: 'tutor' | 'docente' | 'coordinador';
}

interface EstudianteSeed {
  matricula: string;
  nombreCompleto: string;
  cuatrimestreIngreso: number;
  semanaActual: number;
  bachilleratoProcedencia: string;
  distanciaCampusKm: number;
  tutorCorreo: string;
}

interface SeguimientoSeed {
  matricula: string;
  porcentajeAsistencia: number;
  parcialesReprobados: number;
  semanasSinEntregasConsecutivas: number;
  entregasTotalesPorcentaje: number;
  diasAtras: number;
}

interface IntervencionSeed {
  matricula: string;
  tipoApoyo:
    | 'Asesoría Académica'
    | 'Canalización Psicológica'
    | 'Gestión de Beca / Transporte'
    | 'Entrevista Individual'
    | 'Contacto Familiar';
  acuerdos: string;
  diasAtras: number;
  marcarAtendida?: boolean;
}

interface HistorialConfig {
  slug: string;
  tasaBase: number;
  umbralDistanciaKm: number;
}

const USUARIOS_SEED: UsuarioSeed[] = [
  { nombre: 'Laura Méndez Ríos', correo: 'tutor@institucion.edu.mx', rol: 'tutor' },
  { nombre: 'Carlos Ortega Salas', correo: 'carlos.ortega@institucion.edu.mx', rol: 'tutor' },
  { nombre: 'Jorge Ramírez Luna', correo: 'docente@institucion.edu.mx', rol: 'docente' },
  { nombre: 'Patricia Salinas Vega', correo: 'coordinador@institucion.edu.mx', rol: 'coordinador' },
];

const ESTUDIANTES_SEED: EstudianteSeed[] = [
  { matricula: '20261045', nombreCompleto: 'Ana Sofía Hernández Cruz', cuatrimestreIngreso: 2, semanaActual: 5, bachilleratoProcedencia: 'CBTis', distanciaCampusKm: 32, tutorCorreo: 'tutor@institucion.edu.mx' },
  { matricula: '20261046', nombreCompleto: 'Luis Ángel Martínez Pérez', cuatrimestreIngreso: 1, semanaActual: 4, bachilleratoProcedencia: 'CECyTEG', distanciaCampusKm: 26, tutorCorreo: 'tutor@institucion.edu.mx' },
  { matricula: '20261047', nombreCompleto: 'María Fernanda López Ortiz', cuatrimestreIngreso: 4, semanaActual: 6, bachilleratoProcedencia: 'SABES', distanciaCampusKm: 25, tutorCorreo: 'tutor@institucion.edu.mx' },
  { matricula: '20261048', nombreCompleto: 'Diego Ramírez Santos', cuatrimestreIngreso: 3, semanaActual: 3, bachilleratoProcedencia: 'CBTis', distanciaCampusKm: 12, tutorCorreo: 'tutor@institucion.edu.mx' },
  { matricula: '20261049', nombreCompleto: 'Valeria Torres Núñez', cuatrimestreIngreso: 5, semanaActual: 6, bachilleratoProcedencia: 'CECyTEG', distanciaCampusKm: 8, tutorCorreo: 'carlos.ortega@institucion.edu.mx' },
  { matricula: '20261050', nombreCompleto: 'Emiliano Cruz Delgado', cuatrimestreIngreso: 6, semanaActual: 6, bachilleratoProcedencia: 'SABES', distanciaCampusKm: 15, tutorCorreo: 'carlos.ortega@institucion.edu.mx' },
  { matricula: '20261051', nombreCompleto: 'Camila Flores Ibarra', cuatrimestreIngreso: 2, semanaActual: 5, bachilleratoProcedencia: 'CBTis', distanciaCampusKm: 38, tutorCorreo: 'carlos.ortega@institucion.edu.mx' },
  { matricula: '20261052', nombreCompleto: 'Santiago Ruiz Mendoza', cuatrimestreIngreso: 4, semanaActual: 4, bachilleratoProcedencia: 'CECyTEG', distanciaCampusKm: 10, tutorCorreo: 'tutor@institucion.edu.mx' },
  { matricula: '20261053', nombreCompleto: 'Regina Aguilar Peña', cuatrimestreIngreso: 1, semanaActual: 2, bachilleratoProcedencia: 'CECyTEG', distanciaCampusKm: 5, tutorCorreo: 'tutor@institucion.edu.mx' },
];

const SEGUIMIENTOS_SEED: SeguimientoSeed[] = [
  { matricula: '20261045', porcentajeAsistencia: 62, parcialesReprobados: 3, semanasSinEntregasConsecutivas: 4, entregasTotalesPorcentaje: 45, diasAtras: 1 },
  { matricula: '20261046', porcentajeAsistencia: 68, parcialesReprobados: 2, semanasSinEntregasConsecutivas: 3, entregasTotalesPorcentaje: 55, diasAtras: 2 },
  { matricula: '20261047', porcentajeAsistencia: 68, parcialesReprobados: 2, semanasSinEntregasConsecutivas: 1, entregasTotalesPorcentaje: 70, diasAtras: 3 },
  { matricula: '20261048', porcentajeAsistencia: 66, parcialesReprobados: 2, semanasSinEntregasConsecutivas: 0, entregasTotalesPorcentaje: 80, diasAtras: 1 },
  { matricula: '20261049', porcentajeAsistencia: 92, parcialesReprobados: 0, semanasSinEntregasConsecutivas: 1, entregasTotalesPorcentaje: 88, diasAtras: 4 },
  { matricula: '20261050', porcentajeAsistencia: 88, parcialesReprobados: 0, semanasSinEntregasConsecutivas: 0, entregasTotalesPorcentaje: 90, diasAtras: 5 },
  { matricula: '20261051', porcentajeAsistencia: 59, parcialesReprobados: 2, semanasSinEntregasConsecutivas: 5, entregasTotalesPorcentaje: 35, diasAtras: 1 },
  { matricula: '20261052', porcentajeAsistencia: 90, parcialesReprobados: 0, semanasSinEntregasConsecutivas: 3, entregasTotalesPorcentaje: 74, diasAtras: 6 },
  { matricula: '20261053', porcentajeAsistencia: 96, parcialesReprobados: 0, semanasSinEntregasConsecutivas: 0, entregasTotalesPorcentaje: 95, diasAtras: 2 },
];

const INTERVENCIONES_SEED: IntervencionSeed[] = [
  { matricula: '20261046', tipoApoyo: 'Asesoría Académica', acuerdos: 'Se acordó un plan de estudio semanal y asesoría de matemáticas los martes y jueves.', diasAtras: 2 },
  { matricula: '20261052', tipoApoyo: 'Entrevista Individual', acuerdos: 'El estudiante se comprometió a entregar las tareas pendientes y a avisar si vuelve a faltar.', diasAtras: 8, marcarAtendida: true },
  { matricula: '20261048', tipoApoyo: 'Contacto Familiar', acuerdos: 'Se habló con la madre del estudiante para apoyar la asistencia y el cumplimiento de entregas.', diasAtras: 1 },
];

const ESTADO_ALERTA_INICIAL: Record<string, 'pendiente' | 'en_seguimiento' | 'atendida'> = {
  '20261045': 'pendiente',
  '20261046': 'en_seguimiento',
  '20261047': 'pendiente',
  '20261048': 'en_seguimiento',
  '20261051': 'pendiente',
  '20261052': 'atendida',
};

const BACHILLERATOS_HISTORIAL: Record<string, HistorialConfig> = {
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

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

function redondear2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function haceDias(dias: number): Date {
  return new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
}

function construirHistorialSeed() {
  const registros: Array<{
    generacion: number;
    cuatrimestre: number;
    bachilleratoProcedencia: string;
    tasaDesercionHistorica: number;
    umbralDistanciaCriticaKm: number;
  }> = [];

  for (const generacion of GENERACIONES_HISTORICAS) {
    for (let cuatrimestre = 1; cuatrimestre <= 10; cuatrimestre += 1) {
      for (const [bachillerato, config] of Object.entries(BACHILLERATOS_HISTORIAL)) {
        const ajusteCuatrimestre = cuatrimestre <= 3 ? (4 - cuatrimestre) * 1.5 : -(cuatrimestre - 3) * 0.4;
        const ajusteAlternado = cuatrimestre % 2 === 0 ? 0.6 : 0;
        const tasa = limitar(
          config.tasaBase + (AJUSTE_POR_GENERACION[generacion] ?? 0) + ajusteCuatrimestre + ajusteAlternado,
          6,
          42
        );

        registros.push({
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

function evaluarRiesgo(
  estudiante: EstudianteSeed,
  seguimiento: SeguimientoSeed,
  historial: Array<{ bachilleratoProcedencia: string; cuatrimestre: number; tasaDesercionHistorica: number }>
) {
  const asistenciaBaja = seguimiento.porcentajeAsistencia < 70;
  const parcialesReprobados = seguimiento.parcialesReprobados >= 2;
  const semanasSinEntregas = seguimiento.semanasSinEntregasConsecutivas >= 3;
  const reglaProposicionalActiva = (asistenciaBaja && parcialesReprobados) || semanasSinEntregas;

  const componenteAsistencia = limitar((100 - seguimiento.porcentajeAsistencia) * 0.5, 0, 50);
  const componenteParciales = limitar((Math.min(seguimiento.parcialesReprobados, 4) / 4) * 25, 0, 25);
  const componenteSemanas = limitar((Math.min(seguimiento.semanasSinEntregasConsecutivas, 6) / 6) * 20, 0, 20);
  const componenteEntregas = limitar((100 - seguimiento.entregasTotalesPorcentaje) * 0.1, 0, 10);
  const componenteCuatrimestre = estudiante.cuatrimestreIngreso <= 3 ? 10 : estudiante.cuatrimestreIngreso <= 6 ? 4 : 0;
  const componenteDistancia =
    estudiante.distanciaCampusKm > 20
      ? limitar(5 + ((estudiante.distanciaCampusKm - 20) / 20) * 3, 5, 8)
      : limitar((estudiante.distanciaCampusKm / 20) * 2.5, 0, 2.5);

  const historialCoincidente = historial.filter(
    (h) =>
      h.bachilleratoProcedencia.toLowerCase().trim() === estudiante.bachilleratoProcedencia.toLowerCase().trim() &&
      h.cuatrimestre === estudiante.cuatrimestreIngreso
  );
  const tasaHistorica =
    historialCoincidente.length > 0
      ? historialCoincidente.reduce((suma, h) => suma + h.tasaDesercionHistorica, 0) / historialCoincidente.length
      : historial.reduce((suma, h) => suma + h.tasaDesercionHistorica, 0) / Math.max(historial.length, 1);
  const componenteHistorial = limitar((tasaHistorica / 40) * 10, 0, 10);

  const puntajeRiesgo = redondear2(
    limitar(
      componenteAsistencia +
        componenteParciales +
        componenteSemanas +
        componenteEntregas +
        componenteCuatrimestre +
        componenteDistancia +
        componenteHistorial,
      0,
      100
    )
  );

  const nivelRiesgo = puntajeRiesgo >= 70 ? 'alto' : puntajeRiesgo >= 40 ? 'medio' : 'bajo';
  const factoresExplicativos: string[] = [];

  if (reglaProposicionalActiva) {
    factoresExplicativos.push(
      'Se activó la regla crítica de alerta: (asistencia menor al 70% y 2 o más parciales reprobados) o 3 o más semanas seguidas sin entregar tareas.'
    );
  }
  if (asistenciaBaja) {
    factoresExplicativos.push(`Asistencia del ${seguimiento.porcentajeAsistencia}%, menor al 70% mínimo requerido.`);
  }
  if (seguimiento.parcialesReprobados > 0) {
    factoresExplicativos.push(
      `${seguimiento.parcialesReprobados} parcial(es) reprobado(s)${seguimiento.parcialesReprobados >= 2 ? ' (2 o más es señal de alerta académica)' : ''}.`
    );
  }
  if (seguimiento.semanasSinEntregasConsecutivas > 0) {
    factoresExplicativos.push(
      `${seguimiento.semanasSinEntregasConsecutivas} semana(s) consecutiva(s) sin entregar tareas${seguimiento.semanasSinEntregasConsecutivas >= 3 ? ' (3 o más activan la alerta)' : ''}.`
    );
  }
  if (seguimiento.entregasTotalesPorcentaje < 70) {
    factoresExplicativos.push(
      `Solo ha entregado el ${seguimiento.entregasTotalesPorcentaje}% de las actividades totales (menos del 70% esperado).`
    );
  }
  if (estudiante.cuatrimestreIngreso <= 3) {
    factoresExplicativos.push(
      `Cursa el cuatrimestre ${estudiante.cuatrimestreIngreso}: los cuatrimestres 1 a 3 concentran el mayor riesgo histórico de deserción.`
    );
  }
  if (estudiante.distanciaCampusKm > 20) {
    factoresExplicativos.push(
      `Vive a ${estudiante.distanciaCampusKm} km del campus (más de 20 km), lo que agrava el riesgo por traslado.`
    );
  }
  if (historialCoincidente.length > 0) {
    const promedioInstitucional =
      historial.reduce((suma, h) => suma + h.tasaDesercionHistorica, 0) / Math.max(historial.length, 1);
    factoresExplicativos.push(
      `Historial 2021-2025: el bachillerato ${estudiante.bachilleratoProcedencia} registró ${redondear2(tasaHistorica)}% de deserción en el cuatrimestre ${estudiante.cuatrimestreIngreso} (promedio institucional: ${redondear2(promedioInstitucional)}%).`
    );
  }
  if (factoresExplicativos.length === 0) {
    factoresExplicativos.push('No se detectaron señales de riesgo relevantes en el seguimiento actual.');
  }

  return {
    puntajeRiesgo,
    nivelRiesgo,
    reglaProposicionalActiva,
    factoresExplicativos,
    debeGenerarAlerta: reglaProposicionalActiva || puntajeRiesgo >= 60,
  };
}

async function asegurarUsuarios() {
  const passwordHash = await bcrypt.hash(PASSWORD_DEMO, 10);
  const idsPorCorreo = new Map<string, mongoose.Types.ObjectId>();

  for (const usuario of USUARIOS_SEED) {
    const correo = usuario.correo.toLowerCase().trim();
    const existente = await UsuarioModel.findOne({ correo }).select('+passwordHash');

    if (existente) {
      existente.nombre = usuario.nombre;
      existente.rol = usuario.rol;
      const hashActual = (existente as unknown as { passwordHash?: string }).passwordHash;
      const hashValido = typeof hashActual === 'string' && (await bcrypt.compare(PASSWORD_DEMO, hashActual).catch(() => false));
      if (!hashValido) {
        (existente as unknown as { passwordHash: string }).passwordHash = passwordHash;
      }
      await existente.save();
      idsPorCorreo.set(correo, existente._id);
      continue;
    }

    const creado = await UsuarioModel.create({
      nombre: usuario.nombre,
      correo,
      passwordHash,
      rol: usuario.rol,
    });
    idsPorCorreo.set(correo, creado._id);
  }

  return idsPorCorreo;
}

async function asegurarHistorial() {
  const historial = construirHistorialSeed();
  for (const registro of historial) {
    await HistorialGeneracionalModel.updateOne(
      {
        generacion: registro.generacion,
        cuatrimestre: registro.cuatrimestre,
        bachilleratoProcedencia: registro.bachilleratoProcedencia,
      },
      { $set: registro },
      { upsert: true }
    );
  }
  return historial;
}

async function asegurarEstudiantes(idsUsuarioPorCorreo: Map<string, mongoose.Types.ObjectId>) {
  const idsEstudiantePorMatricula = new Map<string, mongoose.Types.ObjectId>();

  for (const estudiante of ESTUDIANTES_SEED) {
    const tutorId = idsUsuarioPorCorreo.get(estudiante.tutorCorreo.toLowerCase().trim());
    if (!tutorId) {
      throw new Error(`No se encontró el tutor ${estudiante.tutorCorreo} para el estudiante ${estudiante.matricula}.`);
    }

    const existente = await EstudianteModel.findOne({ matricula: estudiante.matricula });
    if (existente) {
      existente.nombreCompleto = estudiante.nombreCompleto;
      existente.cuatrimestreIngreso = estudiante.cuatrimestreIngreso;
      existente.semanaActual = estudiante.semanaActual;
      existente.bachilleratoProcedencia = estudiante.bachilleratoProcedencia;
      existente.distanciaCampusKm = estudiante.distanciaCampusKm;
      existente.tutorId = tutorId;
      await existente.save();
      idsEstudiantePorMatricula.set(estudiante.matricula, existente._id);
      continue;
    }

    const creado = await EstudianteModel.create({
      matricula: estudiante.matricula,
      nombreCompleto: estudiante.nombreCompleto,
      cuatrimestreIngreso: estudiante.cuatrimestreIngreso,
      semanaActual: estudiante.semanaActual,
      bachilleratoProcedencia: estudiante.bachilleratoProcedencia,
      distanciaCampusKm: estudiante.distanciaCampusKm,
      tutorId,
    });
    idsEstudiantePorMatricula.set(estudiante.matricula, creado._id);
  }

  return idsEstudiantePorMatricula;
}

async function asegurarSeguimientosYAlertas(
  idsEstudiantePorMatricula: Map<string, mongoose.Types.ObjectId>,
  historial: Array<{ bachilleratoProcedencia: string; cuatrimestre: number; tasaDesercionHistorica: number }>
) {
  const alertasPorMatricula = new Map<string, mongoose.Types.ObjectId>();

  for (const seguimiento of SEGUIMIENTOS_SEED) {
    const estudianteId = idsEstudiantePorMatricula.get(seguimiento.matricula);
    const estudiante = ESTUDIANTES_SEED.find((e) => e.matricula === seguimiento.matricula);
    if (!estudianteId || !estudiante) continue;

    const seguimientoDoc = await SeguimientoAcademicoModel.findOneAndUpdate(
      { estudianteId },
      {
        $set: {
          estudianteId,
          porcentajeAsistencia: seguimiento.porcentajeAsistencia,
          parcialesReprobados: seguimiento.parcialesReprobados,
          semanasSinEntregasConsecutivas: seguimiento.semanasSinEntregasConsecutivas,
          entregasTotalesPorcentaje: seguimiento.entregasTotalesPorcentaje,
          ultimaActualizacion: haceDias(seguimiento.diasAtras),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const evaluacion = evaluarRiesgo(estudiante, seguimiento, historial);
    if (!evaluacion.debeGenerarAlerta) {
      continue;
    }

    const estado = ESTADO_ALERTA_INICIAL[seguimiento.matricula] ?? 'pendiente';
    const alertaDoc = await AlertaRiesgoModel.findOneAndUpdate(
      { estudianteId },
      {
        $set: {
          estudianteId,
          estudianteNombre: estudiante.nombreCompleto,
          matricula: estudiante.matricula,
          cuatrimestreIngreso: estudiante.cuatrimestreIngreso,
          puntajeRiesgo: evaluacion.puntajeRiesgo,
          nivelRiesgo: evaluacion.nivelRiesgo,
          reglaProposicionalActiva: evaluacion.reglaProposicionalActiva,
          factoresExplicativos: evaluacion.factoresExplicativos,
          estado,
          fechaGeneracion: seguimientoDoc.ultimaActualizacion,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    alertasPorMatricula.set(seguimiento.matricula, alertaDoc._id);
  }

  return alertasPorMatricula;
}

async function asegurarIntervenciones(
  idsEstudiantePorMatricula: Map<string, mongoose.Types.ObjectId>,
  idsUsuarioPorCorreo: Map<string, mongoose.Types.ObjectId>,
  alertasPorMatricula: Map<string, mongoose.Types.ObjectId>
) {
  for (const intervencion of INTERVENCIONES_SEED) {
    const estudianteId = idsEstudiantePorMatricula.get(intervencion.matricula);
    const alertaId = alertasPorMatricula.get(intervencion.matricula);
    const estudiante = ESTUDIANTES_SEED.find((e) => e.matricula === intervencion.matricula);
    const tutorId = estudiante ? idsUsuarioPorCorreo.get(estudiante.tutorCorreo.toLowerCase().trim()) : undefined;
    if (!estudianteId || !alertaId || !tutorId) continue;

    const fechaRegistro = haceDias(intervencion.diasAtras);
    const existente = await IntervencionModel.findOne({
      alertaId,
      tipoApoyo: intervencion.tipoApoyo,
      acuerdos: intervencion.acuerdos,
    });
    if (!existente) {
      await IntervencionModel.create({
        alertaId,
        estudianteId,
        tutorId,
        tipoApoyo: intervencion.tipoApoyo,
        acuerdos: intervencion.acuerdos,
        fechaRegistro,
      });
    }

    const estado = intervencion.marcarAtendida ? 'atendida' : 'en_seguimiento';
    await AlertaRiesgoModel.updateOne({ _id: alertaId }, { $set: { estado } });
  }
}

export async function ejecutarSeed(): Promise<void> {
  console.log('Iniciando carga de datos iniciales (seed)...');
  await conectarBaseDatos();

  try {
    const idsUsuarioPorCorreo = await asegurarUsuarios();
    const historial = await asegurarHistorial();
    const idsEstudiantePorMatricula = await asegurarEstudiantes(idsUsuarioPorCorreo);
    const alertasPorMatricula = await asegurarSeguimientosYAlertas(idsEstudiantePorMatricula, historial);
    await asegurarIntervenciones(idsEstudiantePorMatricula, idsUsuarioPorCorreo, alertasPorMatricula);

    const [usuarios, estudiantes, seguimientos, alertas, intervenciones, historialCount] = await Promise.all([
      UsuarioModel.countDocuments(),
      EstudianteModel.countDocuments(),
      SeguimientoAcademicoModel.countDocuments(),
      AlertaRiesgoModel.countDocuments(),
      IntervencionModel.countDocuments(),
      HistorialGeneracionalModel.countDocuments(),
    ]);

    console.log('✅ Seed completado (idempotente).');
    console.log(`- usuarios: ${usuarios}`);
    console.log(`- estudiantes: ${estudiantes}`);
    console.log(`- seguimientos_academicos: ${seguimientos}`);
    console.log(`- alertas_riesgo: ${alertas}`);
    console.log(`- intervenciones: ${intervenciones}`);
    console.log(`- historial_generaciones: ${historialCount}`);
  } finally {
    await desconectarBaseDatos();
  }
}

const esEjecucionDirecta =
  process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url;

if (esEjecucionDirecta) {
  ejecutarSeed().catch((error) => {
    const mensaje = error instanceof Error ? error.message : 'Error desconocido al ejecutar el seed.';
    console.error('❌ Error al ejecutar seed:', mensaje);
    process.exit(1);
  });
}
