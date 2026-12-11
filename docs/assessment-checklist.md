# Auditoría final de NEXORA

Revisión de las tres páginas de la prueba técnica y de las convenciones de [AGENTS.md](../AGENTS.md). El PDF se conserva en la carpeta local ignorada por Git. La matriz cubre los entregables del repositorio. La defensa técnica corresponde a una etapa posterior de la evaluación.

## Matriz de cumplimiento

| PDF | Requisito | Estado | Evidencia |
| --- | --- | --- | --- |
| §2 | Entidad de soporte con campos, prioridades y estados requeridos | Completo | [Entidad y reglas](../src/domain/support-requests/support-request.ts) y [contrato REST](../src/infrastructure/http/support-request-contract.ts). |
| §2.A | Listado REST con búsqueda en título, descripción y cliente, filtros, orden y paginación | Completo | [Listado](../src/presentation/routes/request-list-page.tsx), [selección y orden](../src/domain/support-requests/request-list.ts), [pruebas de dominio](../tests/unit/support-request.test.ts) e [integración](../tests/integration/request-flows.test.tsx). |
| §2.A | Carga, vacío, error, recuperación y adaptación móvil del listado | Completo | [Listado](../src/presentation/routes/request-list-page.tsx) y [tabla](../src/presentation/support-requests/request-table.tsx). Se probó error HTTP 500 con recuperación y búsqueda sin resultados. |
| §2.B | Detalle, edición de estado, prioridad y responsable, confirmación y borrador ante fallos | Completo | [Detalle](../src/presentation/routes/request-detail-page.tsx), [formulario de edición](../src/presentation/support-requests/request-edit-form.tsx) e [integración de actualización](../tests/integration/request-flows.test.tsx). |
| §2.C | Creación con validaciones, mensajes, prevención de doble envío, confirmación y manejo de 4xx/5xx | Completo | [Formulario de creación](../src/presentation/routes/request-create-page.tsx), [mensajes](../src/presentation/support-requests/request-copy.ts) y [pruebas de flujos](../tests/integration/request-flows.test.tsx), que incluyen validación, doble envío, fallo HTTP y fallo de red. |
| §2.D | Estados de interfaz, navegación por teclado, etiquetas, roles, contraste, responsive y persistencia de filtros | Completo | [Select Radix](../src/presentation/shared/select.tsx), [diálogo](../src/presentation/shared/dialog.tsx), [filtros persistentes](../src/presentation/support-requests/use-request-filters.ts) y comprobación en Chrome. |
| §3 | React funcional, TypeScript estricto, lógica separada, estados y respuestas tipados, cancelación | Completo | [TypeScript](../tsconfig.json), [consultas con señal](../src/presentation/support-requests/request-queries.ts), [adaptador REST](../src/infrastructure/http/rest-support-request-repository.ts) y [pruebas de cancelación](../tests/integration/request-flows.test.tsx). Las pantallas son funcionales. El límite de errores usa la API de clase de React. |
| §3 | Capas hexagonales, entidad, puerto, casos de uso, adaptador REST y reemplazo mediante mock | Completo | [Arquitectura implementada](architecture.md#arquitectura-implementada-y-modos-de-ejecución), [puerto](../src/application/support-requests/ports/support-request-repository.ts), [casos de uso](../src/application/support-requests/use-cases/support-request-use-cases.ts), [composición](../src/main.tsx) y [reglas ESLint de importación](../eslint.config.js). |
| §4 | Cuatro endpoints simulados con éxito, latencia y errores 400/404/500 | Completo | [Manejadores](../src/infrastructure/mocks/handlers.ts), [almacén demo](../src/infrastructure/mocks/demo-store.ts) y [pruebas REST](../tests/integration/request-flows.test.tsx). La persistencia y el restablecimiento del mock están cubiertos. |
| §5 | Clientes, usuarios, solicitudes, historial, PK/FK, restricciones, índices y auditoría | Completo | [Esquema](../database/schema.sql) y [guía del modelo](../database/README.md). Se verificaron las restricciones y el rollback de auditoría en PostgreSQL 16.0. |
| §5 | Cinco consultas y explicación de normalización, índices, zonas horarias y auditoría | Completo | [Consultas](../database/queries.sql), [semilla ficticia](../database/seed.sql) y [guía de PostgreSQL](../database/README.md). Las cinco consultas se ejecutaron con sus resultados esperados. |
| §6 | Diagrama, hosting, distribución, identidad, API, persistencia, observabilidad y secretos | Completo | [Propuesta AWS](architecture.md), [SVG](architecture-diagram.svg) y [ADR de arquitectura](adr/0002-aws-serverless-architecture.md). El entregable requerido es el diseño documentado. |
| §6 | Seguridad, escalabilidad, disponibilidad, costos, responsabilidades, ambientes y CI/CD | Completo | [Ambientes y capacidad](architecture.md#ambientes-disponibilidad-y-capacidad), [CI/CD](architecture.md#cicd-propuesto) y [costos](architecture.md#costos-compromisos-y-limitaciones). |
| §7 | Pruebas unitarias de validación, reglas, transformaciones, casos de uso y errores | Completo | [Dominio](../tests/unit/support-request.test.ts), [casos de uso](../tests/unit/support-request-use-cases.test.ts) y [adaptador REST](../tests/unit/rest-support-request-repository.test.ts). |
| §7 | Integración de listado, filtros, creación, actualización y respuestas fallidas | Completo | [Suite de integración](../tests/integration/request-flows.test.tsx) con React Testing Library y MSW. Las pruebas E2E automatizadas son opcionales. |
| §8 | README, código, pruebas, SQL, arquitectura, diagrama y ADR | Completo | [README](../README.md), [punto de arranque](../src/main.tsx), [pruebas](../tests/integration/request-flows.test.tsx), [esquema](../database/schema.sql), [consultas](../database/queries.sql), [arquitectura](architecture.md), [diagrama](architecture-diagram.svg) y [decisiones](architecture.md#registros-de-decisión). |
| §8 | README con descripción, requisitos, instalación, comandos, decisiones, limitaciones, mejoras, despliegue y variables | Completo | [README](../README.md) y [ejemplo de variables públicas](../.env.example). |

## Correcciones realizadas

- El entorno de compilación decide si la demo puede ejecutarse. El build de producción excluye los módulos de MSW y su worker incluso con `VITE_DEMO_MODE=true`. La demo publica el worker directamente desde la versión de MSW instalada.
- Las rutas de creación y detalle cargan bajo demanda con `React.lazy` y `Suspense`. El límite de error mantiene el resto de la interfaz accesible si falla la carga de una ruta. Zod Mini reutiliza la dependencia instalada y conserva las validaciones de las respuestas.
- ESLint verifica las dependencias permitidas por capa. Presentación consume el puerto a través de los casos de uso. El único acceso a `fetch` en `src/` se encuentra en el adaptador REST. Se retiraron exportaciones internas sin consumidores externos.
- Restablecer filtros devuelve el foco al campo de búsqueda. Los diálogos recuperan el foco del control de origen al cerrarse. Tras guardar una edición, el foco pasa al mensaje de confirmación.
- Se añadieron pruebas de validación, orden y desempates, paginación, cancelación efectiva, recuperación del listado, solicitudes REST inválidas y persistencia y restablecimiento del mock. GitHub Actions ejecuta cobertura y ambas compilaciones y publica el informe.

## Resultados de verificación

Se usaron Node.js `20.19.3`, npm `10.8.2`, Vitest `4.1.12` y Vite `8.4.2`.

| Comprobación | Resultado observado |
| --- | --- |
| Instalación desde el lockfile | `npm ci --engine-strict --offline` instaló 350 paquetes en un directorio limpio. |
| Calidad y tipos | `npm run lint` y `npm run typecheck` terminaron correctamente. |
| Pruebas y cobertura | `npm test` y `npm run test:coverage` superaron 33 pruebas en 4 archivos. La prueba de filtros agotó su tiempo durante una ejecución paralela de verificaciones y pasó al ejecutar `npm test` por separado. |
| Builds | Producción y demo compilaron correctamente. El build con `VITE_DEMO_MODE=true` y modo de producción mantuvo el mismo manifiesto que el build normal. Los mapas fuente de producción excluyeron MSW y los mocks. Solo la demo emitió el worker. |
| PostgreSQL | Se ejecutaron los tres scripts y se validaron las cinco consultas en PostgreSQL 16.0 aislado. Se rechazaron 12 operaciones inválidas y se verificó el rollback de auditoría. |
| Accesibilidad y responsive | En Chrome se verificaron el enlace de salto, la selección y el cierre de Radix por teclado, el foco de validación y de confirmación y la ausencia de desbordamientos horizontales a 320 y 390 px en los recorridos probados. En 14 pares de texto y fondo por tema, el contraste estable mínimo fue 5,48:1 en claro y 5,63:1 en oscuro. [Criterio de contraste de texto](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |

### Cobertura V8

Incluye todos los archivos instrumentables de `src/`. Las ramas de aplicación figuran sin porcentaje porque esa capa contiene cero ramas instrumentadas. La composición y el arranque del worker se incluyen en el denominador. Se observaron en Chrome por separado. El comando genera reporte de texto, HTML en `coverage/index.html` y LCOV en `coverage/lcov.info`.

| Capa | Líneas | Funciones | Ramas | Sentencias |
| --- | ---: | ---: | ---: | ---: |
| Dominio | 100 % | 100 % | 100 % | 100 % |
| Aplicación | 100 % | 100 % | — (0/0) | 100 % |
| Infraestructura | 93,60 % | 97,06 % | 78,38 % | 91,10 % |
| Presentación | 91,92 % | 86,61 % | 84,53 % | 90,38 % |
| Compartida | 80,00 % | 100 % | 75,00 % | 72,73 % |
| Composición | 0 % | 0 % | 0 % | 0 % |
| **Global** | **90,57 %** | **89,08 %** | **81,72 %** | **89,05 %** |

### Tamaño de los paquetes

Comparación del JavaScript minificado con Vite. La suma gzip de los fragmentos se calcula a partir del reporte de compilación. Los mapas fuente se generaron en una carpeta local de diagnóstico.

| Producción | Antes | Antes gzip | Después | Después gzip |
| --- | ---: | ---: | ---: | ---: |
| JavaScript inicial del listado | 558,57 kB | 175,68 kB | 451,84 kB | 144,36 kB |
| JavaScript total con rutas diferidas | 558,57 kB | 175,68 kB | 502,63 kB | ≈162,18 kB |

El mapa del build inicial atribuye aproximadamente 206,6 kB minificados a React DOM, 84,5 kB a Zod, 40,7 kB a React Hook Form, 38,7 kB a React Router y 33,1 kB al núcleo de TanStack Query. Radix Select aporta unos 19,2 kB, además de sus primitivas. Estas cifras se estimaron por columnas del mapa fuente. El navegador del recorrido de listado solo descarga el JavaScript inicial. React Hook Form se carga al acceder a creación o detalle. El aviso de 500 kB desapareció con el límite de Vite intacto. [Carga diferida en React](https://react.dev/reference/react/lazy) · [Zod Mini](https://zod.dev/packages/mini)

## Seguridad y alcance operativo

- `npm audit` y `npm audit --omit=dev` reportaron cero vulnerabilidades en el lockfile final. El segundo comando limita el informe a dependencias de producción. [Alcance de npm audit](https://docs.npmjs.com/cli/v10/commands/npm-audit/)
- La revisión de `src/` comprobó la validación externa y la ausencia de `dangerouslySetInnerHTML` y `eval`. Las variables `VITE_*` son públicas. El repositorio versiona el ejemplo de configuración y mantiene excluidos los archivos de entorno y el PDF.
- Node.js `20.19.3` se conserva para reproducir el entorno aprobado. La rama Node.js 20 llegó a fin de soporte. La construcción y la operación futuras requieren validar una rama LTS con mantenimiento vigente. [Ciclo de versiones de Node.js](https://nodejs.org/en/about/previous-releases)
- La autenticación, la API de producción y el despliegue AWS siguen en fase de diseño. La configuración de GitHub Actions se verificó localmente mediante sus comandos. La ejecución remota queda para la siguiente publicación autorizada. La interfaz se comprobó en Chrome, con alcance limitado a los recorridos y contrastes medidos.

## Asistencia de IA

Se utilizó Codex para leer y estructurar los requisitos, proponer la arquitectura y la interfaz, escribir y revisar el código, elaborar SQL, pruebas, documentación y diagrama, y ejecutar las verificaciones locales. Los resultados de pruebas, cobertura, tamaños y auditoría se registraron a partir de las ejecuciones observadas. La justificación de diseño y las limitaciones se conservan en el README, los ADR y esta matriz.
