# AGENTS.md — Muvia Backend

## Contexto y tecnologías

Este repositorio contiene la API de Muvia, un marketplace de muebles y
decoración. El nombre interno del proyecto es `itera-back`.

- NestJS 11 con TypeScript y el adaptador Express.
- Node.js 22 y npm, según el workflow de GitHub Actions.
- PostgreSQL con TypeORM y migraciones versionadas.
- Jest, Supertest y PGlite para pruebas unitarias y de integración.
- Docker y Google Cloud Run para el despliegue.

Consultar `package.json`, `tsconfig.json` y `nest-cli.json` para conocer la
configuración y las versiones del checkout actual.

## Estructura del proyecto

- `src/modules/` organiza la API por dominio, incluidos productos, usuarios,
  autenticación, mercados, cotizaciones, búsqueda, archivos y servicios de IA.
- `src/common/` reúne guards, decoradores, filtros HTTP, middleware, códigos de
  error y utilidades compartidas.
- `src/config/` contiene la configuración del backend y la validación del entorno.
- `src/database/` contiene el origen de datos de TypeORM y las migraciones.
- `src/main.ts` configura el arranque HTTP y `src/app.module.ts` compone la aplicación.
- Las pruebas `*.spec.ts` viven en `src/` y la configuración E2E está en `test/`.
- `docs/` contiene la documentación técnica y `.github/workflows/` define el CI/CD.

## Comandos existentes

- Usar `npm run start:dev` para iniciar NestJS en modo de desarrollo.
- Compilar con `npm run build` y ejecutar la suite con `npm test -- --runInBand`.
- Usar `npm run test:e2e` cuando corresponda al flujo y esté preparado su entorno de prueba.
- Ejecutar `npm run lint` para comprobar el código con ESLint.
- Auditar producción con `npm audit --omit=dev --audit-level=high`.
- Compilar el contenedor del PR con `docker build -t muvia-back:ci .`.
- Compilar antes de aplicar migraciones con `npm run migration:run`. Verificar
  primero la base de datos de destino.

## Forma de trabajar

- Revisar la implementación, sus consumidores y las pruebas del área antes de editar.
- Mantener el alcance solicitado y respetar los cambios existentes del usuario.
- Reutilizar módulos, servicios, DTO, utilidades y pruebas del repositorio.
- Mantener el trabajo en la rama actual. El usuario gestiona las ramas y los commits.
- Obtener autorización explícita antes de realizar pushes, fusiones o despliegues.

## Arquitectura y convenciones de NestJS

- Seguir las convenciones de la versión de NestJS utilizada en el proyecto.
- Aplicar SOLID, mantener responsabilidades claras y evitar duplicación, dependencias
  circulares y abstracciones innecesarias.
- Usar la inyección de dependencias y los proveedores del módulo correspondiente.
- Mantener los controladores centrados en el contrato HTTP. Ubicar las reglas de
  negocio en servicios y seguir el patrón de persistencia del módulo.
- Tipar y validar las entradas externas con DTO compatibles con el `ValidationPipe`
  global. Mantener la lista permitida, el rechazo de propiedades desconocidas y
  la transformación de valores que configura `src/main.ts`.
- Reutilizar los guards, decoradores y verificaciones de identificación, rol y
  propiedad del recurso según el acceso que requiera cada operación.
- Reutilizar las excepciones de NestJS, los códigos de error y el filtro HTTP
  existentes. Preservar los estados, códigos y formatos de respuesta vigentes
  cuando el cambio solicitado conserve el contrato.
- Usar `ConfigService`, la validación existente en `src/config/` y `.env.template`
  para trabajar con la configuración. Mantener credenciales y datos sensibles
  fuera del código y de los registros.
- Reutilizar los proveedores de archivos e IA y sus políticas cuando se ajusten
  a la operación. Usar dobles de prueba para servicios externos.

## Calidad e idioma del código

- Escribir el código en inglés, incluidos nombres, comentarios, docstrings y
  descripciones de pruebas.
- Mantener el tipado explícito donde haga falta y evitar `any` y conversiones
  que oculten errores.
- Limitar cada función o método a 200 líneas. Dividir las funciones extensas por
  responsabilidad y mantener la legibilidad.
- Respetar las convenciones de importación, la configuración de TypeScript,
  ESLint y Prettier y el formato de los archivos que se modifiquen.
- Al sustituir una implementación, retirar el código que quede obsoleto y
  comprobar sus referencias y pruebas. Mantener la limpieza dentro del alcance.

## Persistencia y migraciones

- Usar los repositorios, entidades y consultas parametrizadas de TypeORM
  siguiendo los patrones existentes del módulo.
- Registrar los cambios de esquema en migraciones versionadas y conservar el
  historial de las ya aplicadas. Mantener desactivada la sincronización automática
  en producción, según `src/config/typeorm.config.ts`.
- Comprobar los cambios sobre datos existentes y validar las migraciones en una
  base de prueba. Usar transacciones cuando varias escrituras deban ser atómicas.
- Aplicar los filtros que definen el conjunto antes de contar, ordenar y paginar.
  Mantener las reglas de mercado, moneda y disponibilidad de cada consulta.
- Revisar la compatibilidad entre la API y sus consumidores. Coordinar el orden
  de publicación cuando una parte dependa de un contrato nuevo.

## Acciones que requieren autorización explícita

- Crear scripts, incluidos los temporales o auxiliares.
- Instalar dependencias con `npm ci` en el workspace o añadir, actualizar,
  eliminar o sustituir dependencias.
- Modificar `package.json`, `package-lock.json` u otros manifiestos y archivos de bloqueo.
- Cambiar la configuración de NestJS, TypeScript, TypeORM, ESLint o el entorno.
- Modificar workflows de CI/CD, el `Dockerfile` o la configuración de despliegue.
- Aplicar migraciones a bases de datos compartidas o desplegadas.

Cuando una solución requiera alguna de estas acciones, explicar el cambio
concreto y solicitar autorización antes de ejecutarlo.

## Validación obligatoria antes de la entrega

- Para cambios de código, ejecutar sobre el diff final los pasos locales del job
  `Build application` con la versión de Node.js del workflow. Ejecutar el build,
  la suite completa de Jest y la auditoría de dependencias de producción. Para
  un PR, incluir la compilación del contenedor. La instalación local conserva
  el requisito de autorización anterior.
- Añadir o actualizar pruebas cuando cambie el comportamiento. Usar las pruebas
  de integración existentes cuando el cambio afecte contratos HTTP, consultas
  o migraciones y verificar los casos de error relevantes.
- Ejecutar `npm audit --omit=dev --audit-level=high` antes de subir cambios de
  código. Una salida distinta de cero bloquea la validación del CI aunque el
  lockfile ya fijara las versiones afectadas. Identificar el paquete, la severidad
  y el paso afectado. Antes de ejecutar `npm audit fix` o `npm audit fix --force`,
  revisar la compatibilidad y obtener autorización para modificar dependencias.
- Mantener intactos los umbrales de auditoría y las comprobaciones de CI durante
  la resolución de fallos. Dar por aprobada la validación cuando terminen
  correctamente todos los pasos aplicables. Informar los fallos y pasos pendientes.
- Si el commit final está publicado, revisar en GitHub Actions el
  workflow del SHA exacto, esperar a que termine y revisar los pasos fallidos.
  Registrar por separado el resultado local y el resultado remoto.
- Para cambios exclusivamente documentales, verificar el contenido y el alcance
  del diff.

## Comunicación de la entrega

Responder en español. Indicar de forma concisa qué cambió, las pruebas y
comprobaciones ejecutadas, el estado de GitHub Actions y los bloqueos pendientes.
