# NEXORA — Service Operations

Aplicación de gestión de solicitudes de soporte tecnológico. La demostración incluye 24 solicitudes ficticias, búsqueda, filtros, métricas, edición y creación.

[![Verificaciones en GitHub Actions](https://github.com/dienton82/nexora-service-operations/actions/workflows/ci.yml/badge.svg)](https://github.com/dienton82/nexora-service-operations/actions/workflows/ci.yml)

[Abrir la demostración en Vercel](https://nexora-service-operations.vercel.app/solicitudes)

Vercel aloja el modo demostración con MSW y datos ficticios. AWS corresponde a la arquitectura de producción propuesta.

**Resultados de la auditoría**

- **33 pruebas automatizadas exitosas** y **90,57 % de cobertura global de líneas**, con **100 % en dominio y aplicación**.
- **0 vulnerabilidades** reportadas por `npm audit` y **5 consultas** verificadas en PostgreSQL 16.
- **17 requisitos obligatorios cubiertos** según la [matriz de cumplimiento](docs/assessment-checklist.md).

## Ejecutar

Requiere Node.js `20.19.3` y npm. Desde la raíz del proyecto:

```sh
npm ci
npm run dev
```

Abre la dirección local que indica Vite. El modo demostración intercepta los cuatro endpoints mediante MSW. En **Modo demostración** puedes aplicar latencia, preparar un error HTTP 400, 404 o 500 para la próxima operación elegida y restablecer las solicitudes iniciales. El tema, los filtros y las solicitudes de demo se conservan en el navegador. Utiliza únicamente datos ficticios.

## Verificaciones

```sh
npm run lint
npm run typecheck
npm test
npm run test:coverage
npm run build
npm run build:demo
```

GitHub Actions ejecuta lint, typecheck, pruebas con cobertura y ambas compilaciones con Node.js `20.19.3`. La cobertura V8 incluye todo `src/`, se imprime en la terminal y genera `coverage/index.html` y `coverage/lcov.info`. CI publica `coverage/` como artefacto. Los casos de uso se prueban con el puerto aislado y las pruebas de integración usan los manejadores REST de MSW.

## Compilación y configuración

`npm run build` genera la versión configurada para una API REST. Define `VITE_API_BASE_URL` si la API usa otro origen o un prefijo. La configuración de Vite es pública y se incorpora en la compilación. Configura el alojamiento para devolver `index.html` en las rutas de la SPA.

`npm run build:demo` genera la versión de demostración. Puedes inspeccionarla localmente con `npm run preview`. El service worker requiere localhost o HTTPS. Vite solo habilita MSW en el servidor de desarrollo o en una compilación de demo. `VITE_DEMO_MODE=false` permite desactivar la simulación en esos modos. El build de producción excluye el worker y el código de MSW. Consulta `.env.example`.

## Decisiones y alcance

- La aplicación separa las reglas de negocio del transporte y de React. El punto de composición inyecta el repositorio REST en los casos de uso.
- React Router organiza la navegación y difiere las rutas de creación y detalle. TanStack Query coordina la caché y la cancelación de lecturas. React Hook Form conserva los valores del formulario y Zod Mini valida el contrato externo.
- Los selectores y tooltips incorporan el patrón de shadcn/ui con Radix UI y los tokens visuales de NEXORA.
- El [ADR de dominio y simulación](docs/adr/0001-support-request-rules.md) documenta las decisiones de esta fase.
- La demostración almacena datos por navegador. Una pérdida de conexión después de una escritura puede dejar un resultado incierto. Las escrituras se reintentan solo por acción explícita.
- La [guía de PostgreSQL](database/README.md) describe el modelo, la auditoría y cómo ejecutar el [esquema](database/schema.sql), la [semilla ficticia](database/seed.sql) y las [cinco consultas](database/queries.sql) en una base aislada.
- La [arquitectura AWS propuesta](docs/architecture.md) y el [diagrama](docs/architecture-diagram.svg) describen el despliegue de producción.
- Los ADR de AWS documentan [serverless](docs/adr/0002-aws-serverless-architecture.md), [identidad y permisos](docs/adr/0003-cognito-authentication-authorization.md), [persistencia y conexiones](docs/adr/0004-postgresql-connection-management.md) y [separación de modos](docs/adr/0005-demo-production-separation.md).
- La [matriz de evaluación](docs/assessment-checklist.md) documenta evidencias, verificaciones, cobertura, rendimiento y la asistencia de IA.

## Limitaciones y mejoras futuras

La demo conserva los datos en el navegador. La API autenticada y el despliegue AWS forman parte de la arquitectura propuesta. Las prioridades de una integración futura son validar los catálogos, acordar idempotencia para escrituras inciertas y probar recuperación y concurrencia en staging.
