# Guía rápida para el Agente UI

Este es el **punto único** para consultar y guardar datos. Las pantallas deben
importar desde aquí y no llamar nunca a `src/infrastructure/mocks` ni a `fetch`
directamente.

```ts
import {
  acciones,
  MODO_DATOS,
  ES_MODO_MOCK,
  CREDENCIALES_DEMO,
  mensajeError,
  erroresPorCampo,
  TIPOS_APOYO,
  NIVELES_RIESGO,
  ESTADOS_ALERTA,
} from '../infrastructure/composition';
```

`acciones` cambia automáticamente entre modo mock y API según
`VITE_DATA_SOURCE`. También se re-exportan todos los tipos (`Usuario`,
`Estudiante`, `AlertaTutorVista`, `DetalleRiesgoEstudiante`, etc.).

## 1. Acceso

```ts
const usuario = await acciones.acceso.login({ correo, password });
const sesion = await acciones.acceso.obtenerSesionActual(); // Usuario | null
await acciones.acceso.cerrarSesion();
```

- `login` normaliza el correo (`.trim()` + minúsculas) y valida la contraseña.
- Lanza `ErrorValidacion` (con `.errores` por campo) o `ErrorNoAutenticado`.
- En modo mock, `CREDENCIALES_DEMO` contiene correo, contraseña y nombre de los
  tres roles para los botones rápidos del login.

## 2. Tutor

```ts
const alertas = await acciones.tutor.obtenerAlertas();
const detalle = await acciones.tutor.obtenerDetalleRiesgo(estudianteId);
const intervencion = await acciones.tutor.registrarIntervencion({
  alertaId,
  estudianteId,
  tipoApoyo: 'Asesoría Académica', // uno de TIPOS_APOYO
  acuerdos: 'Texto de 10 a 500 caracteres',
  marcarAtendida: false, // opcional
});
const historial = await acciones.tutor.obtenerIntervenciones(estudianteId);
```

- `obtenerAlertas()` devuelve solo los tutorados del tutor autenticado, ordenados
  por riesgo; cada alerta incluye `semanaActual` y `enVentanaTemprana`.
- `detalle` incluye `evaluacionActual` (puntaje, nivel, condiciones, desglose),
  `comparativaHistorica` (generaciones 2021-2025) y `intervenciones`.
- `registrarIntervencion` mueve la alerta a `en_seguimiento`; con
  `marcarAtendida: true` la deja `atendida`.
- Si el estudiante no es del tutor, lanza `ErrorNoEncontrado` (no revela datos).

## 3. Docente (sin riesgo)

```ts
const estudiantes = await acciones.docente.obtenerEstudiantes();
const confirmacion = await acciones.docente.registrarSeguimiento({
  estudianteId,
  porcentajeAsistencia: 62,
  parcialesReprobados: 3,
  semanasSinEntregasConsecutivas: 4,
  entregasTotalesPorcentaje: 45,
});
```

- `obtenerEstudiantes()` devuelve `{ estudiante, seguimiento }[]` para precargar
  la tabla. No trae alertas, puntajes ni niveles.
- `registrarSeguimiento()` devuelve **solo**
  `{ seguimientoId, estudianteId, mensaje, actualizadoEn }`.
  El riesgo se actualiza por detrás; **no mostrar** ninguna columna ni mensaje de
  riesgo al docente.
- Los campos numéricos aceptan `number | string` (útil para inputs de formulario).
- El docente recibe `ErrorNoPermitido` si intenta usar acciones de tutor.

## 4. Coordinador

```ts
const estudiantes = await acciones.coordinador.listarEstudiantes();
const nuevo = await acciones.coordinador.registrarEstudiante(datosEstudiante);
const editado = await acciones.coordinador.editarEstudiante(id, datosEstudiante);
const conTutor = await acciones.coordinador.asignarTutor(estudianteId, tutorId);
const analitica = await acciones.coordinador.obtenerAnalitica();
const tutores = await acciones.coordinador.obtenerTutores();
```

- `datosEstudiante` requiere: `matricula`, `nombreCompleto`,
  `cuatrimestreIngreso`, `semanaActual`, `bachilleratoProcedencia`,
  `distanciaCampusKm`, `tutorId`.
- Matrícula duplicada → `ErrorValidacion` con `errores.matricula`.
- `obtenerAnalitica()` devuelve retención y atención agregadas por cuatrimestre y
  bachillerato (no datos individuales).
- **No existe ninguna acción de baja.** No agregues botones para eliminar o dar
  de baja estudiantes.

## 5. Manejo de errores y estados

```ts
try {
  setCargando(true);
  const datos = await acciones.tutor.obtenerAlertas();
  setDatos(datos);
} catch (error) {
  setError(mensajeError(error));           // texto listo para mostrar
  setErrores(erroresPorCampo(error));      // { campo: mensaje } para formularios
} finally {
  setCargando(false);
}
```

- Usa `mensajeError(error)` para el aviso general.
- Usa `erroresPorCampo(error)` para pintar el mensaje debajo de cada input.
- Muestra estados de **cargando**, **sin registros**, **error con reintento** y
  **éxito**.

## 6. Modo demo

```ts
if (ES_MODO_MOCK) {
  await acciones.reiniciarDatosDemo?.(); // vuelve a los datos iniciales y cierra sesión
}
```

## 7. Contraseñas de prueba (modo mock)

| Correo | Contraseña | Rol |
|---|---|---|
| `tutor@institucion.edu.mx` | `123456` | tutor |
| `docente@institucion.edu.mx` | `123456` | docente |
| `coordinador@institucion.edu.mx` | `123456` | coordinador |

El tutor de prueba tiene 5 alertas: 1 alta, 3 medias (una ya en seguimiento) y
1 baja con regla crítica ya atendida. El docente ve a los 9 estudiantes sin
ningún indicador de riesgo. El coordinador tiene 2 tutores para asignar.
