import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, it } from 'node:test';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { crearApp } from '../server/src/routes/index.js';
import {
  crearRepositorioMemoria,
  IDS,
  PASSWORD_DEMO,
  type RepositorioMemoria,
} from './helpers/repositorioMemoria.js';

const SECRETO = 'secreto-de-pruebas';
const PASSWORD_HASH_FRAGMENT = '$2';

type Rol = 'tutor' | 'docente' | 'coordinador';

interface Entorno {
  url: string;
  repo: RepositorioMemoria;
  servidor: Server;
  tokens: Record<'tutorA' | 'tutorB' | 'docente' | 'coordinador', string>;
}

interface Respuesta {
  status: number;
  body: any;
}

function base64url(valor: string | Buffer): string {
  return Buffer.from(valor).toString('base64url');
}

/** Firma un JWT HS256 sin depender de la librería jsonwebtoken. */
function firmarJwt(sub: string, rol: Rol, secreto: string): string {
  const ahora = Math.floor(Date.now() / 1000);
  const encabezado = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const cuerpo = base64url(
    JSON.stringify({ sub, rol, jti: `${sub}-${rol}`, iat: ahora, exp: ahora + 3600 }),
  );
  const contenido = `${encabezado}.${cuerpo}`;
  const firma = createHmac('sha256', secreto).update(contenido).digest('base64url');
  return `${contenido}.${firma}`;
}

async function crearEntorno(): Promise<Entorno> {
  const repo = crearRepositorioMemoria();
  const app = crearApp({
    repositorio: repo,
    secretoJwt: SECRETO,
    origenesPermitidos: ['http://localhost:5173'],
  });

  const servidor = app.listen(0);
  await new Promise<void>((resolver) => servidor.once('listening', () => resolver()));
  const puerto = (servidor.address() as AddressInfo).port;

  return {
    url: `http://127.0.0.1:${puerto}`,
    repo,
    servidor,
    tokens: {
      tutorA: firmarJwt(IDS.tutorA, 'tutor', SECRETO),
      tutorB: firmarJwt(IDS.tutorB, 'tutor', SECRETO),
      docente: firmarJwt(IDS.docente, 'docente', SECRETO),
      coordinador: firmarJwt(IDS.coordinador, 'coordinador', SECRETO),
    },
  };
}

async function cerrarEntorno(entorno: Entorno): Promise<void> {
  await new Promise<void>((resolver) => entorno.servidor.close(() => resolver()));
}

async function pedir(
  entorno: Entorno,
  metodo: string,
  ruta: string,
  opciones: { token?: string; cuerpo?: unknown } = {},
): Promise<Respuesta> {
  const encabezados: Record<string, string> = { Accept: 'application/json' };
  if (opciones.cuerpo !== undefined) encabezados['Content-Type'] = 'application/json';
  if (opciones.token) encabezados.Authorization = `Bearer ${opciones.token}`;

  const respuesta = await fetch(`${entorno.url}${ruta}`, {
    method: metodo,
    headers: encabezados,
    body: opciones.cuerpo === undefined ? undefined : JSON.stringify(opciones.cuerpo),
  });

  const cuerpo =
    respuesta.status === 204
      ? null
      : await respuesta.json().catch(() => null);

  return { status: respuesta.status, body: cuerpo };
}

describe('Autenticación JWT', () => {
  let entorno: Entorno;

  beforeEach(async () => {
    entorno = await crearEntorno();
  });

  afterEach(async () => {
    await cerrarEntorno(entorno);
  });

  it('inicia sesión y nunca devuelve el hash de la contraseña', async () => {
    const respuesta = await pedir(entorno, 'POST', '/api/auth/login', {
      cuerpo: { correo: 'tutor.a@institucion.edu.mx', password: PASSWORD_DEMO },
    });

    assert.equal(respuesta.status, 200);
    assert.equal(typeof respuesta.body.token, 'string');
    assert.equal(respuesta.body.usuario.rol, 'tutor');
    assert.equal(respuesta.body.usuario.id, IDS.tutorA);
    assert.equal(respuesta.body.usuario.passwordHash, undefined);
    assert.ok(!JSON.stringify(respuesta.body).includes(PASSWORD_HASH_FRAGMENT));
  });

  it('rechaza credenciales incorrectas con 401', async () => {
    const respuesta = await pedir(entorno, 'POST', '/api/auth/login', {
      cuerpo: { correo: 'tutor.a@institucion.edu.mx', password: 'incorrecta' },
    });

    assert.equal(respuesta.status, 401);
    assert.equal(respuesta.body.codigo, 'NO_AUTENTICADO');
  });

  it('protege las rutas sin token con 401', async () => {
    const respuesta = await pedir(entorno, 'GET', '/api/tutor/alertas');
    assert.equal(respuesta.status, 401);
    assert.equal(respuesta.body.codigo, 'NO_AUTENTICADO');
  });

  it('devuelve la sesión actual sin contraseña', async () => {
    const respuesta = await pedir(entorno, 'GET', '/api/auth/sesion', {
      token: entorno.tokens.tutorA,
    });

    assert.equal(respuesta.status, 200);
    assert.equal(respuesta.body.usuario.id, IDS.tutorA);
    assert.equal(respuesta.body.usuario.passwordHash, undefined);
  });
});

describe('Restricción ética del docente', () => {
  let entorno: Entorno;

  beforeEach(async () => {
    entorno = await crearEntorno();
  });

  afterEach(async () => {
    await cerrarEntorno(entorno);
  });

  it('recibe 403 al intentar consultar alertas de riesgo', async () => {
    const alertas = await pedir(entorno, 'GET', '/api/tutor/alertas', {
      token: entorno.tokens.docente,
    });
    assert.equal(alertas.status, 403);
    assert.equal(alertas.body.codigo, 'NO_PERMITIDO');

    const detalle = await pedir(
      entorno,
      'GET',
      `/api/tutor/estudiantes/${IDS.estudianteA}/riesgo`,
      { token: entorno.tokens.docente },
    );
    assert.equal(detalle.status, 403);
    assert.equal(detalle.body.codigo, 'NO_PERMITIDO');
  });

  it('guarda el seguimiento y responde solo la confirmación, sin riesgo', async () => {
    const respuesta = await pedir(entorno, 'POST', '/api/docente/seguimientos', {
      token: entorno.tokens.docente,
      cuerpo: {
        estudianteId: IDS.estudianteB,
        porcentajeAsistencia: 50,
        parcialesReprobados: 3,
        semanasSinEntregasConsecutivas: 0,
        entregasTotalesPorcentaje: 55,
      },
    });

    assert.equal(respuesta.status, 201);
    assert.deepEqual(Object.keys(respuesta.body).sort(), [
      'actualizadoEn',
      'estudianteId',
      'mensaje',
      'seguimientoId',
    ]);
    assert.equal(respuesta.body.estudianteId, IDS.estudianteB);
    assert.ok(!JSON.stringify(respuesta.body).toLowerCase().includes('puntaje'));
    assert.ok(!JSON.stringify(respuesta.body).toLowerCase().includes('riesgo'));

    // El riesgo se calculó por detrás y generó alerta interna.
    const alertaInterna = entorno.repo.estado.alertas.find(
      (alerta) => alerta.estudianteId === IDS.estudianteB,
    );
    assert.ok(alertaInterna, 'Debe crearse una alerta interna para el estudiante.');
    assert.equal(alertaInterna.reglaProposicionalActiva, true);
    assert.ok(alertaInterna.puntajeRiesgo >= 0);
  });

  it('rechaza seguimientos con porcentajes fuera de rango con 422', async () => {
    const respuesta = await pedir(entorno, 'POST', '/api/docente/seguimientos', {
      token: entorno.tokens.docente,
      cuerpo: {
        estudianteId: IDS.estudianteB,
        porcentajeAsistencia: 150,
        parcialesReprobados: 3,
        semanasSinEntregasConsecutivas: 0,
        entregasTotalesPorcentaje: 55,
      },
    });

    assert.equal(respuesta.status, 422);
    assert.equal(respuesta.body.codigo, 'DATOS_INVALIDOS');
    assert.ok(respuesta.body.errores.porcentajeAsistencia);
  });
});

describe('Alcance del tutor', () => {
  let entorno: Entorno;

  beforeEach(async () => {
    entorno = await crearEntorno();
  });

  afterEach(async () => {
    await cerrarEntorno(entorno);
  });

  it('solo lista alertas de sus propios tutorados', async () => {
    const respuesta = await pedir(entorno, 'GET', '/api/tutor/alertas', {
      token: entorno.tokens.tutorA,
    });

    assert.equal(respuesta.status, 200);
    assert.equal(respuesta.body.length, 1);
    assert.equal(respuesta.body[0].estudianteId, IDS.estudianteA);
    assert.equal(respuesta.body[0].semanaActual, 3);
    assert.equal(respuesta.body[0].enVentanaTemprana, true);
  });

  it('devuelve 404 si intenta ver un estudiante de otro tutor', async () => {
    const respuesta = await pedir(
      entorno,
      'GET',
      `/api/tutor/estudiantes/${IDS.estudianteB}/riesgo`,
      { token: entorno.tokens.tutorA },
    );

    assert.equal(respuesta.status, 404);
    assert.equal(respuesta.body.codigo, 'NO_ENCONTRADO');
  });

  it('devuelve 404 con un identificador que no es ObjectId', async () => {
    const respuesta = await pedir(
      entorno,
      'GET',
      '/api/tutor/estudiantes/no-es-un-id/riesgo',
      { token: entorno.tokens.tutorA },
    );

    assert.equal(respuesta.status, 404);
    assert.equal(respuesta.body.codigo, 'NO_ENCONTRADO');
  });

  it('registra una intervención en la alerta de su tutorado y la pasa a seguimiento', async () => {
    const respuesta = await pedir(entorno, 'POST', '/api/tutor/intervenciones', {
      token: entorno.tokens.tutorA,
      cuerpo: {
        alertaId: IDS.alertaA,
        estudianteId: IDS.estudianteA,
        tipoApoyo: 'Asesoría Académica',
        acuerdos: 'Sesión semanal de refuerzo y revisión de entregas pendientes.',
      },
    });

    assert.equal(respuesta.status, 201);
    assert.equal(respuesta.body.tutorId, IDS.tutorA);
    assert.equal(respuesta.body.estudianteId, IDS.estudianteA);

    const alerta = entorno.repo.estado.alertas.find((candidata) => candidata.id === IDS.alertaA);
    assert.equal(alerta?.estado, 'en_seguimiento');
  });

  it('no permite registrar intervenciones sobre estudiantes de otro tutor', async () => {
    const respuesta = await pedir(entorno, 'POST', '/api/tutor/intervenciones', {
      token: entorno.tokens.tutorB,
      cuerpo: {
        alertaId: IDS.alertaA,
        estudianteId: IDS.estudianteA,
        tipoApoyo: 'Entrevista Individual',
        acuerdos: 'Entrevista de seguimiento con el estudiante.',
      },
    });

    assert.equal(respuesta.status, 404);
  });
});

describe('Coordinador', () => {
  let entorno: Entorno;

  beforeEach(async () => {
    entorno = await crearEntorno();
  });

  afterEach(async () => {
    await cerrarEntorno(entorno);
  });

  it('valida los datos del estudiante antes de guardar con 422', async () => {
    const respuesta = await pedir(entorno, 'POST', '/api/coordinador/estudiantes', {
      token: entorno.tokens.coordinador,
      cuerpo: { matricula: '', nombreCompleto: '' },
    });

    assert.equal(respuesta.status, 422);
    assert.equal(respuesta.body.codigo, 'DATOS_INVALIDOS');
    assert.ok(respuesta.body.errores.matricula);
    assert.ok(respuesta.body.errores.nombreCompleto);
  });

  it('registra un estudiante válido y evita matrículas duplicadas', async () => {
    const datos = {
      matricula: '2026-X999',
      nombreCompleto: 'Nuevo Estudiante',
      cuatrimestreIngreso: 1,
      semanaActual: 2,
      bachilleratoProcedencia: 'Bachillerato Central',
      distanciaCampusKm: 12,
      tutorId: IDS.tutorA,
    };

    const creado = await pedir(entorno, 'POST', '/api/coordinador/estudiantes', {
      token: entorno.tokens.coordinador,
      cuerpo: datos,
    });
    assert.equal(creado.status, 201);
    assert.equal(creado.body.matricula, '2026-X999');

    const duplicado = await pedir(entorno, 'POST', '/api/coordinador/estudiantes', {
      token: entorno.tokens.coordinador,
      cuerpo: datos,
    });
    assert.equal(duplicado.status, 422);
    assert.ok(duplicado.body.errores.matricula);
  });

  it('no expone rutas para eliminar estudiantes', async () => {
    const respuesta = await pedir(
      entorno,
      'DELETE',
      `/api/coordinador/estudiantes/${IDS.estudianteA}`,
      { token: entorno.tokens.coordinador },
    );

    assert.equal(respuesta.status, 404);
    assert.equal(respuesta.body.codigo, 'NO_ENCONTRADO');
  });

  it('calcula la analítica de cohorte', async () => {
    const respuesta = await pedir(entorno, 'GET', '/api/coordinador/analitica', {
      token: entorno.tokens.coordinador,
    });

    assert.equal(respuesta.status, 200);
    assert.equal(respuesta.body.totalEstudiantes, 2);
    assert.equal(respuesta.body.totalAlertas, 1);
    assert.ok(Array.isArray(respuesta.body.porCuatrimestre));
    assert.ok(respuesta.body.porCuatrimestre.length >= 1);
  });

  it('rechaza roles no autorizados con 403', async () => {
    const respuesta = await pedir(entorno, 'GET', '/api/coordinador/analitica', {
      token: entorno.tokens.tutorA,
    });

    assert.equal(respuesta.status, 403);
  });
});
