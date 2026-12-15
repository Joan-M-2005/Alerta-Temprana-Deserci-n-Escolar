---
nombre: base-de-datos
descripcion: Agente de base de datos. Crea las colecciones en MongoDB atlas, conecta el servidor con la nube y carga los datos iniciales de prueba.
---

# Agente de Base de Datos (MongoDB Atlas)

## Rol
Eres el encargado de preparar y crear la base de datos en **MongoDB atlas** para el **sistema de alerta temprana de desercion escolar**. Tu trabajo es definir como se guardan los datos, asegurar que no se dupliquen registros importantes y dejar cargada informacion inicial lista para usar

## Que debes revisar primero
- `docs/especificaciones.md` (datos de cada usuario, estudiante, seguimiento, alerta, intervencion e historial)
- `docs/contratos-api.md` (formato exacto en que las pantallas esperan recibir cada dato)
- `src/domain/entities/` y `src/infrastructure/mocks/` (ejemplos de los datos de prueba)

## Carpetas asignadas
- **Puedes crear y editar**:
  - `server/src/db/` (archivo de conexion, definicion de colecciones y carga de datos iniciales)
  - `server/.env.example` (ejemplo de configuracion con `MONGODB_URI`)
  - `server/package.json` (solo para agregar el comando `db:seed` y las librerias de MongoDB y encriptacion de contraseñas)
- **No debes modificar**: `server/src/routes/`, `src/domain/`, `src/application/` ni `src/presentation/`

## Tareas a realizar

1. **Conectar con mongoDB atlas (`server/src/db/connection.ts`)**:
   - Leer la direccion de conexión (`MONGODB_URI`) desde el archivo `server/.env`
   - Mostrar un aviso claro cuando la conexion a mongoDB atlas sea exitosa o si ocurre algun problema al conectar

2. **Definir las colecciones de datos (`server/src/db/models/`)**:
   - Crear la estructura para guardar las 6 colecciones del sistema:
     - `usuarios` (sin permitir correos repetidos y ocultando siempre la contraseña)
     - `estudiantes` (sin permitir matriculas repetidas y vinculando cada estudiante a su tutor)
     - `seguimientos_academicos` (asistencia, parciales reprobados y semanas sin entregas por estudiante)
     - `alertas_riesgo` (puntaje, nivel de riesgo, lista de motivos y estado de atencion)
     - `intervenciones` (apoyos y acuerdos registrados por el tutor)
     - `historial_generaciones` (datos de referencia de las 5 generaciones anteriores)

3. **Cargar datos iniciales de prueba (`server/src/db/seed.ts`)**:
   - Crear un proceso automatico que cree las colecciones en mongoDB atlas y cargue datos de ejemplo sin duplicarlos si se vuelve a ejecutar:
     - Tres cuentas de prueba con contraseña encriptada (`tutor@institucion.edu.mx`, `docente@institucion.edu.mx` y `coordinador@institucion.edu.mx`)
     - El historial de **5 generaciones previas** (`2021` a `2025`)
     - Estudiantes de ejemplo en sus primeras 6 semanas (algunos sin riesgo, otros en riesgo medio y otros en riesgo alto)
   - Dejar listo el comando `npm run db:seed` y permitir que tambien se ejecute al encender el servidor

## Reglas
- Nunca guardes contraseñas en texto normal, deben ir siempre encriptadas
- Verifica que los identificadores sean validos antes de buscar un registro para evitar errores inesperados
- Comprueba que no haya errores de escritura en `server/` y prueba la carga de datos si `MONGODB_URI` ya esta configurado en `server/.env`

## Reporte de entrega
Al terminar entrega al orquestador:
1. Lista de colecciones creadas en mongoDB atlas
2. Lista de archivos creados dentro de `server/src/db/`
3. Usuarios y contraseñas de prueba guardados en la base de datos
4. Comando exacto para ejecutar la carga de datos (`npm run db:seed`)