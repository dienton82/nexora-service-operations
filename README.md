# NEXORA — Service Operations

Aplicación de gestión de solicitudes de soporte tecnológico. La demostración incluye 24 solicitudes ficticias, búsqueda, filtros, métricas, edición y creación.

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
npm run build
```

GitHub Actions ejecuta esas comprobaciones con Node.js `20.19.3`. Los casos de uso se prueban con el puerto aislado y las pruebas de integración usan los manejadores REST de MSW.

## Compilación y configuración

`npm run build` genera la versión configurada para una API REST. Define `VITE_API_BASE_URL` si la API usa otro origen o un prefijo. La configuración de Vite es pública y se incorpora en la compilación. Configura el alojamiento para devolver `index.html` en las rutas de la SPA.

`npm run build:demo` genera la versión de demostración. Puedes inspeccionarla localmente con `npm run preview`. El service worker requiere localhost o HTTPS. Usa `VITE_DEMO_MODE` para activar o desactivar explícitamente el modo demo. Consulta `.env.example`.

## Decisiones y alcance

- La aplicación separa las reglas de negocio del transporte y de React. El punto de composición inyecta el repositorio REST en los casos de uso.
- Los selectores y tooltips incorporan el patrón de shadcn/ui con Radix UI y los tokens visuales de NEXORA.
- El [ADR de dominio y simulación](docs/adr/0001-support-request-rules.md) documenta las decisiones de esta fase.
- La demostración almacena datos por navegador. Una pérdida de conexión después de una escritura puede dejar un resultado incierto. Las escrituras se reintentan solo por acción explícita.
- La [guía de PostgreSQL](database/README.md) describe el modelo, la auditoría y cómo ejecutar el [esquema](database/schema.sql), la [semilla ficticia](database/seed.sql) y las [cinco consultas](database/queries.sql) en una base aislada.
- La [arquitectura AWS propuesta](docs/architecture.md) y el [diagrama](docs/architecture-diagram.svg) describen el despliegue de producción.
- Los ADR de AWS documentan [serverless](docs/adr/0002-aws-serverless-architecture.md), [identidad y permisos](docs/adr/0003-cognito-authentication-authorization.md), [persistencia y conexiones](docs/adr/0004-postgresql-connection-management.md) y [separación de modos](docs/adr/0005-demo-production-separation.md).
