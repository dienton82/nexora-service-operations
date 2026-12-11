# ADR 0002. Arquitectura serverless en AWS

**Estado:** propuesta.

## Contexto

NEXORA es una SPA estática con cuatro endpoints REST síncronos. La capacidad de la API será independiente del alojamiento del frontend. La carga inicial se considera variable y se medirá en staging.

## Decisión

Publicar la SPA en S3 privado con distribución CloudFront y OAC. Usar API Gateway HTTP API regional y una Lambda inicial como adaptador de entrada y punto de composición del backend. Preservar casos de uso separados del repositorio PostgreSQL. Fijar un límite de concurrencia de Lambda para proteger la base.

## Alternativas y consecuencias

Un contenedor en ECS ofrece procesos persistentes y mayor control del pool, con más infraestructura que operar. Una REST API de API Gateway se reevaluaría si surgen funciones específicas de ese producto. HTTP API cubre las rutas y la validación JWT previstas. Lambda reduce operación de servidores y exige controlar arranques en frío, límites de ejecución y conexiones. La disponibilidad de datos se decide en el [ADR 0004](0004-postgresql-connection-management.md). [Arquitectura](../architecture.md#servicios-propuestos)
