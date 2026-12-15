# Contratos de API — Sistema de Alerta Temprana de Deserción Escolar

Documento de referencia para los agentes de **Base de Datos** y **Backend/Seguridad**.
Define las rutas, los datos de entrada y salida, las reglas de autorización y la
forma exacta en que las pantallas consumen la información a través de
`src/infrastructure/composition`.

- URL base: `http://localhost:3000/api` (`VITE_API_BASE_URL`).
- Formato: JSON UTF-8.
- Autenticación: `Authorization: Bearer <token JWT>` en todas las rutas privadas.
- El frontend usa los datos simulados cuando `VITE_DATA_SOURCE=mock`; al cambiar a
  `VITE_DATA_SOURCE=api` debe consumir exactamente estas rutas.

---

## 1. Reglas inviolables

1. **El docente nunca recibe riesgo.** Las rutas de alertas y puntajes responden
   `403 NO_PERMITIDO` a un token con rol `docente`. Cuando el docente guarda un
   seguimiento, el servidor calcula el riesgo internamente y responde **solo** la
   confirmación del guardado.
2. **El tutor solo ve a sus tutorados.** Toda consulta de un tutor se filtra por
   `estudiante.tutorId === token.sub`. Si el estudiante no está asignado, se
   responde `404 NO_ENCONTRADO` (no se revela su existencia).
3. **No existe ninguna ruta ni acción de baja académica.** El sistema solo detecta
   riesgos y registra apoyos.
4. **Los estudiantes no inician sesión** ni reciben alertas o etiquetas.
5. La contraseña nunca se devuelve en ninguna respuesta.

## 2. Regla de riesgo y motivos (debe coincidir con `src/domain/rules/evaluadorRiesgo.ts`)

```text
P := porcentajeAsistencia < 70
Q := parcialesReprobados >= 2
R := semanasSinEntregasConsecutivas >= 3

reglaProposicionalActiva = (P && Q) || R
puntajeRiesgo = recortar(0..100, suma de componentes)
nivelRiesgo = alto (>= 70) | medio (>= 40) | bajo (< 40)

Se genera/actualiza AlertaRiesgo si:
  reglaProposicionalActiva === true  OR  puntajeRiesgo >= 60
```

Componentes del puntaje (idénticos en mock y servidor):

| Componente | Fórmula | Máximo |
|---|---|---|
| Asistencia | `(100 - asistencia) * 0.50` | 50 |
| Parciales reprobados | `min(parciales, 4) / 4 * 25` | 25 |
| Semanas sin entregas | `min(semanas, 6) / 6 * 20` | 20 |
| Entregas totales | `(100 - entregas) * 0.10` | 10 |
| Cuatrimestre | `1-3: 10`, `4-6: 4`, `7-10: 0` | 10 |
| Distancia | `>20 km: 5 + ((km-20)/20)*3` (tope 8); `<=20 km: km/20*2.5` | 8 |
| Historial 2021-2025 | `min(10, tasaBachillerato/40*10)` | 10 |

`factoresExplicativos` es un arreglo de textos en español con cada causa cumplida
(por ejemplo: `"Asistencia del 62%, menor al 70% mínimo requerido."`). Es
obligatorio mostrarlo al tutor en el panel de explicabilidad.

---

## 3. Formato de error uniforme

Todas las respuestas de error usan:

```json
{
  "codigo": "DATOS_INVALIDOS",
  "mensaje": "Revisa los datos: hay campos con errores.",
  "errores": {
    "porcentajeAsistencia": "La asistencia debe estar entre 0% y 100%."
  }
}
```

| Código | HTTP | Cuándo |
|---|---|---|
| `DATOS_INVALIDOS` | 422 | Campos vacíos, fuera de rango, correo inválido, matrícula duplicada. |
| `NO_AUTENTICADO` | 401 | Sin token, token inválido/expirado o credenciales incorrectas. |
| `NO_PERMITIDO` | 403 | El rol no puede ejecutar la acción (ej. docente consultando alertas). |
| `NO_ENCONTRADO` | 404 | El registro no existe o no pertenece al alcance del usuario. |
| `ERROR_INTERNO` | 500 | Fallo no controlado; mensaje genérico sin detalles técnicos. |

`errores` solo aparece en `DATOS_INVALIDOS` y sus llaves coinciden con los nombres
de campo que usan los formularios del frontend.

---

## 4. Autenticación

### `POST /api/auth/login`

Público. Valida correo (minúsculas, `.trim()`) y contraseña (bcrypt).

```json
{ "correo": "tutor@institucion.edu.mx", "password": "123456" }
```

**200**

```json
{
  "token": "<jwt>",
  "usuario": {
    "id": "u-tutor-1",
    "nombre": "Laura Méndez Ríos",
    "correo": "tutor@institucion.edu.mx",
    "rol": "tutor"
  }
}
```

Errores: `422 DATOS_INVALIDOS`, `401 NO_AUTENTICADO` (credenciales incorrectas).
El payload sugerido del JWT es `{ "sub": "<usuarioId>", "rol": "tutor|docente|coordinador" }`.

### `POST /api/auth/logout`

Privado. Invalida el token si se usa lista negra o expiración corta. **204** sin cuerpo.

### `GET /api/auth/sesion`

Privado. **200**

```json
{
  "usuario": { "id": "u-tutor-1", "nombre": "Laura Méndez Ríos", "correo": "tutor@institucion.edu.mx", "rol": "tutor" }
}
```

Si el token no es válido: `401 NO_AUTENTICADO`.

---

## 5. Módulo Tutor

Todas las rutas exigen rol `tutor`; cualquier otro rol recibe `403 NO_PERMITIDO`.

### `GET /api/tutor/alertas`

Devuelve las alertas **únicamente de los estudiantes asignados** al tutor,
ordenadas por `puntajeRiesgo` descendente y luego por fecha.

**200** — arreglo de `AlertaTutorVista`:

```json
[
  {
    "id": "alerta-e-001",
    "estudianteId": "e-001",
    "estudianteNombre": "Ana Sofía Hernández Cruz",
    "matricula": "20261045",
    "cuatrimestreIngreso": 2,
    "puntajeRiesgo": 80.9,
    "nivelRiesgo": "alto",
    "reglaProposicionalActiva": true,
    "factoresExplicativos": [
      "Se activó la regla crítica de alerta: (asistencia menor al 70% y 2 o más parciales reprobados) o 3 o más semanas seguidas sin entregar tareas.",
      "Asistencia del 62%, menor al 70% mínimo requerido.",
      "3 parciales reprobados (2 o más es señal de alerta académica).",
      "4 semanas consecutivas sin entregar tareas (3 o más activan la alerta).",
      "Cursa el cuatrimestre 2: los cuatrimestres 1 a 3 concentran el mayor riesgo histórico de deserción.",
      "Vive a 32 km del campus (más de 20 km), lo que agrava el riesgo por traslado.",
      "Historial 2021-2025: el bachillerato CBTis registró 30% de deserción en el cuatrimestre 2 (promedio institucional: 20,5%)."
    ],
    "estado": "pendiente",
    "fechaGeneracion": "2026-12-10T15:04:05.000Z",
    "semanaActual": 5,
    "enVentanaTemprana": true
  }
]
```

### `GET /api/tutor/estudiantes/:estudianteId/riesgo`

Panel de explicabilidad completo. Si el estudiante no está asignado al tutor:
`404 NO_ENCONTRADO`.

**200** — `DetalleRiesgoEstudiante`

```json
{
  "estudiante": {
    "id": "e-001",
    "matricula": "20261045",
    "nombreCompleto": "Ana Sofía Hernández Cruz",
    "cuatrimestreIngreso": 2,
    "semanaActual": 5,
    "bachilleratoProcedencia": "CBTis",
    "distanciaCampusKm": 32,
    "tutorId": "u-tutor-1"
  },
  "seguimiento": {
    "id": "seg-001",
    "estudianteId": "e-001",
    "porcentajeAsistencia": 62,
    "parcialesReprobados": 3,
    "semanasSinEntregasConsecutivas": 4,
    "entregasTotalesPorcentaje": 45,
    "ultimaActualizacion": "2026-12-10T15:04:05.000Z"
  },
  "alerta": {
    "id": "alerta-e-001",
    "estudianteId": "e-001",
    "estudianteNombre": "Ana Sofía Hernández Cruz",
    "matricula": "20261045",
    "cuatrimestreIngreso": 2,
    "puntajeRiesgo": 80.9,
    "nivelRiesgo": "alto",
    "reglaProposicionalActiva": true,
    "factoresExplicativos": ["..."],
    "estado": "pendiente",
    "fechaGeneracion": "2026-12-10T15:04:05.000Z"
  },
  "evaluacionActual": {
    "puntajeRiesgo": 80.9,
    "nivelRiesgo": "alto",
    "reglaProposicionalActiva": true,
    "condiciones": { "asistenciaBaja": true, "parcialesReprobados": true, "semanasSinEntregas": true },
    "factoresExplicativos": ["..."],
    "desglose": {
      "asistencia": 19,
      "parciales": 18.75,
      "semanasSinEntregas": 13.33,
      "entregas": 5.5,
      "cuatrimestre": 10,
      "distancia": 6.8,
      "historial": 7.5
    },
    "comparativaHistorica": {
      "bachillerato": "CBTis",
      "cuatrimestre": 2,
      "generaciones": [2021, 2022, 2023, 2024, 2025],
      "tasaDesercionBachillerato": 30,
      "tasaDesercionPromedioInstitucional": 20.5,
      "diferenciaPuntos": 9.5,
      "registrosConsiderados": 5
    }
  },
  "comparativaHistorica": {
    "bachillerato": "CBTis",
    "cuatrimestre": 2,
    "generaciones": [2021, 2022, 2023, 2024, 2025],
    "tasaDesercionBachillerato": 30,
    "tasaDesercionPromedioInstitucional": 20.5,
    "diferenciaPuntos": 9.5,
    "registrosConsiderados": 5
  },
  "intervenciones": []
}
```

`seguimiento` y `evaluacionActual` pueden ser `null` si el docente aún no captura
datos. `alerta` puede ser `null` si el riesgo no alcanzó los umbrales.

### `GET /api/tutor/estudiantes/:estudianteId/intervenciones`

**200** — arreglo de `IntervencionTutoria` ordenado por `fechaRegistro` descendente:

```json
[
  {
    "id": "int-001",
    "alertaId": "alerta-e-002",
    "estudianteId": "e-002",
    "tutorId": "u-tutor-1",
    "tipoApoyo": "Asesoría Académica",
    "acuerdos": "Se acordó un plan de estudio semanal y asesoría de matemáticas los martes y jueves.",
    "fechaRegistro": "2026-12-09T15:04:05.000Z"
  }
]
```

### `POST /api/tutor/intervenciones`

**Request**

```json
{
  "alertaId": "alerta-e-002",
  "estudianteId": "e-002",
  "tipoApoyo": "Entrevista Individual",
  "acuerdos": "Se acordó revisar avances cada semana y mantener contacto con la familia.",
  "marcarAtendida": false
}
```

Validaciones: `tipoApoyo` debe ser uno de
`Asesoría Académica | Canalización Psicológica | Gestión de Beca / Transporte | Entrevista Individual | Contacto Familiar`;
`acuerdos` entre 10 y 500 caracteres (`.trim()`). El servidor inyecta `tutorId`
desde el JWT y valida que alerta y estudiante pertenezcan al tutor.

**201** — `IntervencionTutoria` creada.
Efecto colateral: la alerta pasa de `pendiente` a `en_seguimiento`; con
`marcarAtendida: true` pasa a `atendida`. Nunca elimina la alerta.

---

## 6. Módulo Docente

Rutas exclusivas del rol `docente`.

### `GET /api/docente/estudiantes`

**200** — arreglo de `EstudianteDocenteVista`:

```json
[
  {
    "estudiante": {
      "id": "e-001",
      "matricula": "20261045",
      "nombreCompleto": "Ana Sofía Hernández Cruz",
      "cuatrimestreIngreso": 2,
      "semanaActual": 5,
      "bachilleratoProcedencia": "CBTis",
      "distanciaCampusKm": 32,
      "tutorId": "u-tutor-1"
    },
    "seguimiento": {
      "id": "seg-001",
      "estudianteId": "e-001",
      "porcentajeAsistencia": 62,
      "parcialesReprobados": 3,
      "semanasSinEntregasConsecutivas": 4,
      "entregasTotalesPorcentaje": 45,
      "ultimaActualizacion": "2026-12-10T15:04:05.000Z"
    }
  }
]
```

**Restricción:** esta respuesta no incluye `puntajeRiesgo`, `nivelRiesgo`,
`reglaProposicionalActiva`, `factoresExplicativos` ni alertas.

### `POST /api/docente/seguimientos`

**Request**

```json
{
  "estudianteId": "e-001",
  "porcentajeAsistencia": 62,
  "parcialesReprobados": 3,
  "semanasSinEntregasConsecutivas": 4,
  "entregasTotalesPorcentaje": 45
}
```

Validaciones: asistencia y entregas `0-100`; parciales entero `0-10`; semanas
entero `0-15`; estudiante existente.

**201** — **única** respuesta permitida al docente:

```json
{
  "seguimientoId": "seg-010",
  "estudianteId": "e-001",
  "mensaje": "Seguimiento académico guardado correctamente.",
  "actualizadoEn": "2026-12-11T18:30:00.000Z"
}
```

El servidor guarda el seguimiento, recalcula el riesgo y crea/actualiza la
`AlertaRiesgo` internamente. **No devolver ningún campo de riesgo.**

---

## 7. Módulo Coordinador

Rutas exclusivas del rol `coordinador`.

### `GET /api/coordinador/estudiantes`

**200** — arreglo de `Estudiante` (todos los estudiantes, ordenados por nombre):

```json
[
  {
    "id": "e-001",
    "matricula": "20261045",
    "nombreCompleto": "Ana Sofía Hernández Cruz",
    "cuatrimestreIngreso": 2,
    "semanaActual": 5,
    "bachilleratoProcedencia": "CBTis",
    "distanciaCampusKm": 32,
    "tutorId": "u-tutor-1"
  }
]
```

### `POST /api/coordinador/estudiantes`

**Request**

```json
{
  "matricula": "20261099",
  "nombreCompleto": "Nuevo Estudiante de Prueba",
  "cuatrimestreIngreso": 2,
  "semanaActual": 3,
  "bachilleratoProcedencia": "CBTis",
  "distanciaCampusKm": 21.5,
  "tutorId": "u-tutor-1"
}
```

Validaciones: matrícula única de 5 a 20 caracteres alfanuméricos (guiones permitidos);
nombre 3-100; cuatrimestre entero 1-10; semana entera 1-15; bachillerato 3-100;
distancia 0-300; tutor existente con rol `tutor`. Todos los textos con `.trim()`.

**201** — `Estudiante` creado. No crea seguimiento ni alerta hasta que el docente capture datos.

### `PUT /api/coordinador/estudiantes/:id`

Mismo body y validaciones que el alta. `404 NO_ENCONTRADO` si el id no existe;
`422` si la matrícula pertenece a otro estudiante. **200** — `Estudiante` actualizado.
Si el estudiante ya tiene seguimiento, el servidor recalcula su riesgo por detrás.

### `PATCH /api/coordinador/estudiantes/:id/tutor`

**Request**

```json
{ "tutorId": "u-tutor-2" }
```

**200** — `Estudiante` con el nuevo tutor. Valida que el tutor exista y tenga rol `tutor`.

### `GET /api/coordinador/analitica`

**200** — `AnaliticaCohorte`

```json
{
  "generadoEn": "2026-12-11T18:30:00.000Z",
  "totalEstudiantes": 9,
  "totalAlertas": 6,
  "alertasPendientes": 3,
  "alertasEnSeguimiento": 2,
  "alertasAtendidas": 1,
  "tasaAtencionGlobal": 16.7,
  "totalTutores": 2,
  "generacionesHistoricas": [2021, 2022, 2023, 2024, 2025],
  "porCuatrimestre": [
    {
      "cuatrimestre": 1,
      "totalEstudiantes": 2,
      "estudiantesConAlerta": 1,
      "estudiantesRiesgoAlto": 0,
      "estudiantesRiesgoMedio": 1,
      "promedioPuntajeRiesgo": 63.6,
      "alertasPendientes": 0,
      "alertasEnSeguimiento": 1,
      "alertasAtendidas": 0,
      "tasaAtencion": 0,
      "tasaRetencionEstimada": 75.1,
      "tasaDesercionHistoricaPromedio": 24.9
    }
  ],
  "porBachillerato": [
    {
      "bachillerato": "CBTis",
      "totalEstudiantes": 3,
      "estudiantesConAlerta": 3,
      "promedioPuntajeRiesgo": 70.8,
      "tasaRetencionEstimada": 73.5,
      "tasaDesercionHistoricaPromedio": 26.5
    }
  ]
}
```

Métricas:
- `tasaAtencion` / `tasaAtencionGlobal`: alertas `atendida` / total de alertas × 100.
- `tasaRetencionEstimada`: 100 − tasa histórica de deserción promedio (2021-2025).
- `promedioPuntajeRiesgo`: promedio de la última alerta de cada estudiante del grupo.
- Se usa la **última alerta por estudiante** para no duplicar conteos.

### `GET /api/coordinador/tutores`

**200** — arreglo de usuarios con rol `tutor`:

```json
[
  { "id": "u-tutor-1", "nombre": "Laura Méndez Ríos", "correo": "tutor@institucion.edu.mx", "rol": "tutor" },
  { "id": "u-tutor-2", "nombre": "Carlos Ortega Salas", "correo": "carlos.ortega@institucion.edu.mx", "rol": "tutor" }
]
```

---

## 8. Salud del servicio

### `GET /api/salud`

Público. **200**

```json
{ "estado": "ok", "baseDatos": "conectada" }
```

---

## 9. Correspondencia con la composición del frontend

| Acción en `src/infrastructure/composition` | Método y ruta |
|---|---|
| `acciones.acceso.login` | `POST /auth/login` |
| `acciones.acceso.cerrarSesion` | `POST /auth/logout` |
| `acciones.acceso.obtenerSesionActual` | `GET /auth/sesion` |
| `acciones.tutor.obtenerAlertas` | `GET /tutor/alertas` |
| `acciones.tutor.obtenerDetalleRiesgo` | `GET /tutor/estudiantes/:id/riesgo` |
| `acciones.tutor.obtenerIntervenciones` | `GET /tutor/estudiantes/:id/intervenciones` |
| `acciones.tutor.registrarIntervencion` | `POST /tutor/intervenciones` |
| `acciones.docente.obtenerEstudiantes` | `GET /docente/estudiantes` |
| `acciones.docente.registrarSeguimiento` | `POST /docente/seguimientos` |
| `acciones.coordinador.listarEstudiantes` | `GET /coordinador/estudiantes` |
| `acciones.coordinador.registrarEstudiante` | `POST /coordinador/estudiantes` |
| `acciones.coordinador.editarEstudiante` | `PUT /coordinador/estudiantes/:id` |
| `acciones.coordinador.asignarTutor` | `PATCH /coordinador/estudiantes/:id/tutor` |
| `acciones.coordinador.obtenerAnalitica` | `GET /coordinador/analitica` |
| `acciones.coordinador.obtenerTutores` | `GET /coordinador/tutores` |

El adaptador HTTP debe:
1. Enviar `Content-Type: application/json` y `Authorization: Bearer <token>`.
2. Convertir respuestas 4xx/5xx al formato de error de la sección 3 y lanzar
   `ErrorNoAutenticado`, `ErrorNoPermitido`, `ErrorNoEncontrado` o
   `ErrorValidacion` (de `src/domain/errors`).
3. Guardar el token en el almacenamiento de sesión y limpiarlo al cerrar sesión.

---

## 10. Colecciones MongoDB sugeridas

| Colección | Campos principales | Índices / restricciones |
|---|---|---|
| `usuarios` | `nombre`, `correo`, `passwordHash`, `rol` | `correo` único (minúsculas); nunca exponer `passwordHash`. |
| `estudiantes` | `matricula`, `nombreCompleto`, `cuatrimestreIngreso`, `semanaActual`, `bachilleratoProcedencia`, `distanciaCampusKm`, `tutorId` | `matricula` única; índice `tutorId`. |
| `seguimientos_academicos` | `estudianteId`, `porcentajeAsistencia`, `parcialesReprobados`, `semanasSinEntregasConsecutivas`, `entregasTotalesPorcentaje`, `ultimaActualizacion` | índice compuesto `{ estudianteId: 1, ultimaActualizacion: -1 }`. |
| `alertas_riesgo` | `estudianteId`, `estudianteNombre`, `matricula`, `cuatrimestreIngreso`, `puntajeRiesgo`, `nivelRiesgo`, `reglaProposicionalActiva`, `factoresExplicativos`, `estado`, `fechaGeneracion` | índices `{ estudianteId: 1 }`, `{ estado: 1 }`, `{ puntajeRiesgo: -1 }`. |
| `intervenciones` | `alertaId`, `estudianteId`, `tutorId`, `tipoApoyo`, `acuerdos`, `fechaRegistro` | índices `{ estudianteId: 1 }`, `{ alertaId: 1 }`, `{ tutorId: 1 }`. |
| `historial_generaciones` | `generacion`, `cuatrimestre`, `bachilleratoProcedencia`, `tasaDesercionHistorica`, `umbralDistanciaCriticaKm` | único `{ generacion, cuatrimestre, bachilleratoProcedencia }`. |

Todos los documentos deben exponer `_id` como `id` string. Las fechas son
ISO-8601 (`Date` en Mongo se serializa a ISO).

## 11. Datos semilla obligatorios

- **Generaciones históricas:** 2021, 2022, 2023, 2024 y 2025; cuatrimestres 1-10;
  bachilleratos `CECyTEG`, `CBTis` y `SABES` (150 registros en el mock).
- **Usuarios** (contraseña `123456`, hash bcrypt en MongoDB):

| Correo | Rol | Nombre |
|---|---|---|
| `tutor@institucion.edu.mx` | tutor | Laura Méndez Ríos |
| `docente@institucion.edu.mx` | docente | Jorge Ramírez Luna |
| `coordinador@institucion.edu.mx` | coordinador | Patricia Salinas Vega |
| `carlos.ortega@institucion.edu.mx` | tutor (apoyo) | Carlos Ortega Salas |

- **Estudiantes de ejemplo:** 9 estudiantes en semanas 1-6 con casos sin riesgo,
  riesgo medio y riesgo alto (incluye uno con alerta por la regla R y otro con
  alerta ya atendida).

## 12. Notas para el adaptador mock

- Claves de `localStorage`: `satu:datos:v1` (datos) y `satu:sesion:v1` (sesión).
- Cada operación simula una latencia de 300-500 ms.
- `acciones.reiniciarDatosDemo()` borra los cambios y vuelve a la semilla.
- El mock guarda las contraseñas en texto plano **solo para demostración**; el
  servidor real debe usar `bcryptjs` y nunca devolverlas.
