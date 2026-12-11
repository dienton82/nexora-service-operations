# NEXORA — Service Operations

## Contexto y objetivo

NEXORA es una aplicación web para gestionar solicitudes de soporte tecnológico de clientes ficticios. La prueba técnica en `.assessment/prueba-tecnica-desarrollador-front.pdf` orienta el alcance de la entrega. Prioriza los requisitos obligatorios, la claridad de la arquitectura y la calidad de los flujos principales. Mantén la solución proporcional al tiempo disponible.

## Alcance obligatorio de la evaluación

- **Entidad `SupportRequest`.** Incluye `id`, `title`, `description`, `customer`, `priority`, `status`, `assignedTo` opcional, `createdAt` y `updatedAt`. Las prioridades son `low`, `medium`, `high` y `critical`. Los estados son `open`, `in_progress`, `resolved` y `closed`.
- **Listado.** Consulta REST con búsqueda por título, descripción y cliente, filtros combinables por estado y prioridad, orden por fecha y prioridad y paginación. Aplica búsqueda, filtros y orden antes de paginar. Incluye estados de carga, error y vacío y una vista adaptable.
- **Detalle.** Muestra la información y permite cambiar estado, responsable y prioridad. Pide confirmación antes de guardar. Comunica éxito o error y conserva el borrador ante fallos de red.
- **Creación.** Valida el formulario, muestra mensajes claros, previene el doble envío, confirma el éxito y maneja errores HTTP 4xx y 5xx. Conserva los datos ingresados si falla el envío.
- **UX.** Ofrece estados de carga, error, vacío y éxito donde correspondan, navegación por teclado, semántica HTML, etiquetas, contraste y persistencia de filtros.
- **API simulada.** Implementa `GET /support-requests`, `GET /support-requests/:id`, `POST /support-requests` y `PATCH /support-requests/:id`. Permite reproducir éxito, latencia y errores 400, 404 y 500 con MSW.
- **PostgreSQL.** Entrega `database/schema.sql` con clientes, usuarios o responsables, solicitudes e historial de cambios. Incluye PK, FK, restricciones de estado y prioridad, índices justificados y campos de auditoría. Entrega `database/queries.sql` con solicitudes abiertas por prioridad, vencidas sin resolver, tiempo medio de resolución por cliente, último estado por solicitud y responsables con más pendientes. Explica normalización, índices, fechas, zonas horarias y auditoría.
- **AWS.** Entrega `docs/architecture.md` y `docs/architecture-diagram.svg`. Cubre hosting y distribución del frontend, autenticación y autorización, API, PostgreSQL, observabilidad y secretos. Justifica seguridad, escalabilidad, disponibilidad, costos, responsabilidades, ambientes, CI/CD y protección de credenciales.
- **Pruebas y entrega.** Incluye `src/`, `tests/`, ambos scripts SQL, `docs/adr/`, la documentación de arquitectura y `README.md`. Aplica la estrategia de pruebas y los criterios de terminado de este archivo.

## Arquitectura y estructura

| Ubicación | Responsabilidad y dependencias |
| --- | --- |
| `src/domain/support-requests/` | Entidad, tipos y reglas de negocio. Independiente de React, HTTP y persistencia. |
| `src/application/support-requests/` | Puerto `SupportRequestRepository` y casos de uso para listar, consultar, crear y actualizar. Depende del dominio y define sus contratos con los adaptadores. |
| `src/infrastructure/http/` | Repositorio REST que implementa el puerto. Usa `fetch`, valida respuestas externas, traduce DTO y errores y propaga la señal de cancelación. |
| `src/infrastructure/mocks/` | Manejadores MSW y datos ficticios. Mantiene el contrato REST del adaptador real. |
| `src/presentation/` | Rutas, pantallas, layout, formularios y hooks. Consume casos de uso a través de dependencias inyectadas. Accede al estado remoto mediante TanStack Query. |
| `src/shared/` | Utilidades transversales pequeñas, independientes de las funcionalidades y de sus adaptadores. |
| `src/main.tsx` | Punto de composición. Conecta repositorio, casos de uso, proveedores y UI. Selecciona el modo demo mediante configuración explícita. |
| `tests/unit/`, `tests/integration/` | Pruebas de lógica aislada y pruebas de los flujos mediante la UI y el contrato REST. |

Las dependencias apuntan hacia el dominio. La presentación y la infraestructura dependen del núcleo mediante sus contratos. El núcleo desconoce los adaptadores y la UI no importa `fetch`, Axios ni detalles de infraestructura. Mantén la validación de formatos en los límites y las reglas de negocio en el dominio.

## Stack y convenciones de código

- Usa React con componentes funcionales, TypeScript estricto y Vite estable compatible con Node.js `20.19.3`. Verifica esa compatibilidad con el conjunto completo de dependencias y conserva el lockfile.
- Usa React Router para navegación, TanStack Query para estado remoto, React Hook Form y Zod para formularios y validación, MSW para simular la API, Tailwind CSS para estilos y Lucide React para iconos. Usa Vitest y React Testing Library para pruebas.
- Los selectores y tooltips siguen el patrón de shadcn/ui con las primitivas Select y Tooltip de Radix UI y los tokens visuales de NEXORA.
- Prefiere estado local para interacciones de pantalla. Incorpora Redux o Zustand solo si existe una necesidad demostrable. Reutiliza las soluciones existentes antes de añadir dependencias o abstracciones.
- Escribe código, identificadores y nombres de archivos en inglés. Usa español en la interfaz, documentación y commits. Escribe comentarios en español solo cuando expliquen contexto relevante.
- Separa presentación y lógica. Mantén componentes enfocados, evita renders innecesarios y tipa entradas, respuestas, errores y estados. Evita `any` salvo justificación concreta.
- Cancela lecturas obsoletas propagando `AbortSignal` hasta `fetch`. Valida respuestas externas con Zod antes de mapearlas al dominio. Actualiza la caché tras escrituras confirmadas. Bloquea envíos simultáneos y desactiva los reintentos automáticos de escrituras.
- Persiste el tema, los filtros y los datos ficticios del mock entre recargas. Incluye un control para restablecer los datos de demostración a su estado inicial y refresca las vistas que los consumen. Mantén el borrador del formulario ante fallos de red.

## Sistema de diseño

- Mantén una identidad premium, minimalista y tecnológica. Define tokens para `#171717`, `#292725`, `#A17C38`, `#C9A66B`, `#E8D5AE` y `#F7F5F0`, con roles semánticos para ambos temas. Usa Manrope en encabezados e Inter en textos de interfaz.
- Usa modo claro y oscuro persistente, sidebar plegable, composición Bento y glassmorphism discreto en superficies que mantengan el contraste. Usa botones sólidos, sin degradados ni azul corporativo.
- Combina texto con color o iconos en los indicadores de estado y prioridad. Usa Lucide React y da nombre accesible a los controles que solo muestran un icono.
- Adapta los flujos a pantallas pequeñas. Mantén animaciones sutiles y respeta `prefers-reduced-motion`.

## Pruebas, seguridad y accesibilidad

- **Unitarias.** Cubre validaciones, transformaciones, casos de uso, manejo de errores y reglas de prioridad y estado. Prioriza cobertura significativa en dominio y aplicación. Prueba comportamientos y evita casos artificiales creados solo para subir la cobertura.
- **Integración.** Usa React Testing Library y MSW para verificar listado, filtros, creación, actualización de estado y respuestas fallidas. Incluye el bloqueo de doble envío y la conservación del borrador. Controla latencia y errores de forma determinista y aísla datos y caché entre pruebas.
- **CI.** Configura GitHub Actions para ejecutar lint, typecheck, tests y build con Node.js `20.19.3`. E2E, automatización de accesibilidad y mediciones de rendimiento son opcionales tras cumplir el alcance obligatorio.
- **Seguridad.** Usa exclusivamente datos ficticios en datos de prueba, documentación y capturas. Excluye datos personales e información institucional real. Trata las variables del frontend como públicas, conserva los secretos del lado servidor y documenta autorización en la API y credenciales de mínimo privilegio para CI/CD. Mantén el mock limitado al modo demo y a pruebas.
- **Accesibilidad.** Usa HTML semántico, etiquetas asociadas, controles operables por teclado, foco visible, contraste suficiente en ambos temas y mensajes de estado accesibles. Gestiona el foco al abrir y cerrar confirmaciones. Verifica manualmente los recorridos principales con teclado y en móvil.

## Definición de terminado

- Los recorridos de listado, detalle y creación cumplen el alcance obligatorio, también con latencia y fallos. Una lectura obsoleta se cancela y una escritura fallida conserva el borrador. El doble envío genera una sola solicitud.
- Tras recargar se conservan tema, filtros y datos de demo. El restablecimiento recupera la semilla ficticia y actualiza las vistas.
- Los dos scripts SQL se verifican en PostgreSQL con datos ficticios que ejercitan las cinco consultas. El diagrama y la explicación de AWS cubren el alcance indicado.
- La instalación limpia, lint, typecheck, pruebas y build se verifican en el entorno aprobado. Registra los resultados efectivamente observados y cualquier verificación pendiente. Completa README y ADR junto con el código.

## Git y documentación

- Mantén cambios enfocados, revisa el diff y usa commits breves en español con verbo en imperativo. Versiona el lockfile junto con los cambios de dependencias.
- Mantén el PDF de la prueba fuera del control de versiones y de cualquier publicación. No hagas push ni despliegues sin autorización.
- El `README.md` incluye descripción, prerrequisitos, instalación, comandos de ejecución y pruebas, decisiones técnicas, limitaciones, mejoras futuras, despliegue y variables de entorno sin secretos reales.
- Usa `docs/adr/` para registrar contexto, decisión y consecuencias de las decisiones relevantes. Explicita los supuestos sobre transiciones de estado, vencimiento, medición de resolución, orden y persistencia del mock. Actualiza la documentación al cambiar el comportamiento.
- Lee primero las secciones relevantes de los archivos y evita relecturas completas sin motivo. Usa explicaciones breves y evita duplicar documentación.
