# ADR 0004. Persistencia y conexiones PostgreSQL

**Estado:** propuesta.

## Contexto

El [modelo PostgreSQL](../../database/README.md) ya expresa las relaciones de NEXORA y registra el historial de forma transaccional. La concurrencia de Lambda puede agotar las conexiones de un escritor aun con baja utilización de cómputo.

## Decisión

Conservar RDS PostgreSQL privado como escritor único. Proponer Single-AZ para staging y Multi-AZ para producción. Usar conexiones TLS verificadas, un pool pequeño reutilizado, concurrencia reservada y margen para administración. Recuperar las credenciales desde Secrets Manager y mantener el actor y la auditoría en la transacción del modelo existente.

## Alternativas y consecuencias

RDS Proxy aporta reutilización y puede mejorar la reconexión durante un failover. Añade una dependencia y costo y su beneficio disminuye cuando las sesiones quedan fijadas. Habilitarlo si las pruebas muestran presión sobre el presupuesto de conexiones y el pool acotado resulta insuficiente, o si la reconexión justifica el cambio. DynamoDB exigiría replantear restricciones, informes y trazabilidad. RDS conserva esas garantías y requiere operar backups, restauraciones y migraciones. [Capacidad y disponibilidad](../architecture.md#ambientes-disponibilidad-y-capacidad)
