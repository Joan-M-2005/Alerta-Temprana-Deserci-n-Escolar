# Especificaciones del Proyecto: Sistema de Alerta Temprana de Deserción Escolar

## 1. Objetivo del Sistema
Plataforma web institucional para detectar a tiempo (durante las **primeras 6 semanas** del cuatrimestre, con prioridad en **1.º, 2.º y 3.º cuatrimestre**) a los estudiantes que corren riesgo de abandonar sus estudios. El sistema explica de manera clara los motivos del riesgo para que el **Tutor** pueda brindar apoyo oportuno y llevar un registro de su seguimiento.

## 2. Tipos de Usuario, Permisos y Reglas Éticas

| Rol | Descripción | Permisos y Restricciones Obligatorias |
| :--- | :--- | :--- |
| **`tutor`** | Tutor académico asignado a grupos | Ve las alertas tempranas y los motivos del riesgo **únicamente de sus estudiantes asignados**; registra y da seguimiento a los apoyos brindados. |
| **`docente`** | Profesor de asignatura | Registra asistencias, parciales reprobados y entregas de tareas. **Restricción ética:** Tiene bloqueado el acceso a puntajes, etiquetas y alertas de riesgo para evitar que trate diferente o con prejuicios al estudiante. |
| **`coordinador`** | Coordinador de tutorías / Administrador | Registra y edita estudiantes, les asigna un tutor, consulta estadísticas generales por generación o bachillerato y revisa que se atiendan las alertas. |

- **Reglas obligatorias de privacidad y ética:**
  1. Los estudiantes **nunca** reciben ni ven alertas, puntajes o etiquetas de riesgo.
  2. Ninguna pantalla ni función del sistema permite dar de baja o sugerir la baja académica de un estudiante.
  3. Toda consulta de información personal requiere haber iniciado sesión con una cuenta válida.

---

## 3. Datos del Sistema y Reglas de Validación

### A. Usuario (`Usuario`)
- `id`: identificador único en texto.
- `nombre`: texto obligatorio, entre 2 y 80 caracteres (sin espacios extra al inicio o final).
- `correo`: correo electrónico institucional válido, obligatorio, único y guardado en minúsculas.
- `password`: contraseña obligatoria al crear la cuenta, mínimo 6 caracteres (siempre guardada de forma encriptada).
- `rol`: opción obligatoria (`tutor`, `docente` o `coordinador`).

### B. Estudiante (`Estudiante`)
- `id`: identificador único en texto.
- `matricula`: texto obligatorio y único, entre 5 y 20 caracteres (ejemplo: `"20261045"`).
- `nombreCompleto`: texto obligatorio, entre 3 y 100 caracteres.
- `cuatrimestreIngreso`: número entero obligatorio del `1` al `10` (vigilancia prioritaria en `1`, `2` y `3`).
- `semanaActual`: número entero obligatorio del `1` al `15` (ventana temprana en semanas `1` a `6`).
- `bachilleratoProcedencia`: texto obligatorio, entre 3 y 100 caracteres (ejemplo: `"CECyTEG"`, `"CBTis"`, `"SABES"`).
- `distanciaCampusKm`: número con decimales obligatorio entre `0` y `300`.
- `tutorId`: identificador obligatorio del usuario con rol `tutor` asignado al estudiante.

### C. Seguimiento Académico (`SeguimientoAcademico`)
- `id`: identificador único en texto.
- `estudianteId`: identificador obligatorio del estudiante.
- `porcentajeAsistencia`: número con decimales obligatorio del `0` al `100`.
- `parcialesReprobados`: número entero obligatorio del `0` al `10`.
- `semanasSinEntregasConsecutivas`: número entero obligatorio del `0` al `15`.
- `entregasTotalesPorcentaje`: número con decimales obligatorio del `0` al `100`.
- `ultimaActualizacion`: fecha y hora exacta de la última modificación.

### D. Evaluación y Alerta de Riesgo (`AlertaRiesgo`)
- `id`: identificador único en texto.
- `estudianteId`: identificador del estudiante.
- `estudianteNombre`: nombre del estudiante.
- `matricula`: matrícula del estudiante.
- `cuatrimestreIngreso`: cuatrimestre que cursa.
- `puntajeRiesgo`: calificación del `0` al `100` que indica el nivel de riesgo.
- `nivelRiesgo`: clasificación a elegir (`bajo`, `medio` o `alto`).
- `reglaProposicionalActiva`: verdadero o falso (`true` o `false`), indica si se cumplió la condición crítica de alerta inmediata.
- `factoresExplicativos`: lista de frases claras en español detallando los motivos exactos del riesgo.
- `estado`: estado de atención (`pendiente`, `en_seguimiento` o `atendida`).
- `fechaGeneracion`: fecha y hora exacta en que se creó o actualizó la alerta.

### E. Intervención de Tutoría (`IntervencionTutoria`)
- `id`: identificador único en texto.
- `alertaId`: identificador obligatorio de la alerta atendida.
- `estudianteId`: identificador obligatorio del estudiante.
- `tutorId`: identificador del tutor que inició sesión y registró el apoyo.
- `tipoApoyo`: opción obligatoria a elegir entre: `"Asesoría Académica"`, `"Canalización Psicológica"`, `"Gestión de Beca / Transporte"`, `"Entrevista Individual"` o `"Contacto Familiar"`.
- `acuerdos`: texto amplio obligatorio, entre 10 y 500 caracteres.
- `fechaRegistro`: fecha y hora exacta del registro.

### F. Historial Generacional (`HistorialGeneracional`)
- Información de referencia de las **5 generaciones previas** (`2021` a `2025`), organizada por `generacion`, `cuatrimestre`, `bachilleratoProcedencia`, porcentaje histórico de abandono (`tasaDesercionHistorica` del `0` al `100`) y distancia crítica al campus (`umbralDistanciaCriticaKm`), usada como apoyo para calcular el riesgo actual.

---

## 4. Cálculo del Riesgo y Activación de Alertas

1. **Condición de Alerta Inmediata:**
   - Se activa la alerta automática (`reglaProposicionalActiva = true`) si ocurre **cualquiera** de estas dos situaciones:
     - El estudiante tiene **menos de 70% de asistencia** (`porcentajeAsistencia < 70`) **y** tiene **2 o más parciales reprobados** (`parcialesReprobados >= 2`).
     - El estudiante lleva **3 o más semanas seguidas sin entregar tareas** (`semanasSinEntregasConsecutivas >= 3`).

2. **Puntaje de Riesgo (0 a 100) y Explicación de Motivos:**
   - Combina el desempeño actual (asistencia, entregas y parciales en semanas 1 a 6) con los datos históricos de las 5 generaciones anteriores, dando mayor peso si el estudiante cursa del **1.º al 3.º cuatrimestre** (`cuatrimestreIngreso <= 3`), si vive a más de **20 km** del campus (`distanciaCampusKm > 20`) o si proviene de un bachillerato con alta deserción histórica.
   - Si se cumple la condición inmediata **o** el `puntajeRiesgo` es de **60 o más**, el sistema crea o actualiza una `AlertaRiesgo` con la lista legible de cada motivo detectado.

---

## 5. Pantallas y Rutas del Sistema

- **Público (`/login`)**: Inicio de sesión único con correo y contraseña que lleva automáticamente a cada usuario a su pantalla correspondiente (`/tutor`, `/docente` o `/coordinador`).
- **Módulo Tutor (`/tutor`)**:
  - Lista ordenada de alertas tempranas (semanas 1 a 6) únicamente de sus estudiantes asignados.
  - Panel de **Explicación de los Motivos del Riesgo** (detalle visual de asistencia, entregas, parciales, distancia y comparación histórica, sin mostrar opciones de baja académica).
  - Formulario para registrar apoyos (`IntervencionTutoria`) e historial de seguimiento.
- **Módulo Docente (`/docente`)**:
  - Tabla de captura rápida de asistencia (`%`), parciales reprobados y semanas sin entregas por estudiante. **Sin indicadores, colores ni columnas de riesgo.**
- **Módulo Coordinador (`/coordinador` y `/coordinador/estudiantes`)**:
  - Panel resumen (`/coordinador`) con indicadores de retención por cuatrimestre (1.º a 3.º), comparación por bachillerato y porcentaje de alertas atendidas.
  - Gestión de estudiantes y asignación de tutores (`/coordinador/estudiantes`).