# PostgreSQL de NEXORA

Este módulo define la persistencia relacional y los informes de solicitudes de soporte. El [ADR de dominio](../docs/adr/0001-support-request-rules.md) fija la semántica de estados, prioridades, vencimientos y resolución.

## Modelo relacional

| Tabla | Datos y relaciones |
| --- | --- |
| `nexora.customers` | Catálogo de clientes con identidad numérica, código único y fecha de alta. Un cliente puede tener varias solicitudes. |
| `nexora.support_users` | Catálogo de usuarios o equipos responsables. Un usuario puede actuar en el historial y tener solicitudes asignadas. La asignación es opcional. |
| `nexora.support_requests` | Estado actual de la solicitud. Usa el identificador textual de `SupportRequest`, una FK obligatoria al cliente y una FK opcional al responsable. Registra las fechas y los actores de creación y actualización. |
| `nexora.support_request_history` | Un registro por alta o cambio de fila, con una FK a la solicitud, el actor, el instante y los valores resultantes. Incluye cliente, responsable, texto, prioridad, estado y fecha límite. |

Los nombres de clientes y responsables se resuelven por FK. La tabla de solicitudes contiene los valores vigentes y el historial conserva instantáneas deliberadas para auditoría. Las FK restringen los borrados de registros referenciados. El historial inicial protege también la eliminación física de una solicitud.

Una capa de API puede proyectar `customer` y `assignedTo` desde los catálogos, omitir `assignedTo` cuando la FK sea nula y serializar `createdAt` y `updatedAt` como ISO 8601. `due_at` es un atributo de persistencia.

## Restricciones e índices

- Las PK y los códigos únicos identifican los registros. `NOT NULL` protege datos obligatorios y `CHECK` valida contenido, longitudes y cronología. Una fecha límite definida debe ser igual o posterior al alta.
- Los tipos enumerados validan `open`, `in_progress`, `resolved`, `closed` y el orden de prioridad `low < medium < high < critical`. El alta parte de `open` y las actualizaciones admiten cualquiera de los cuatro estados.
- El identificador, la fecha y el actor del alta son inmutables. La fecha de actualización puede coincidir con la anterior y debe avanzar o mantenerse.

| Índice | Patrón de acceso |
| --- | --- |
| `support_requests_open_priority_idx` | Ordena solicitudes abiertas por prioridad, fecha de creación e identificador. |
| `support_requests_pending_due_idx` | Busca vencimientos por fecha entre pendientes con plazo definido. El reloj se evalúa en la consulta. |
| `support_requests_pending_assignee_idx` | Agrupa pendientes asignadas por responsable. |
| `support_requests_customer_idx` | Facilita la unión de clientes con sus solicitudes. |
| `support_request_history_latest_idx` | Busca la última instantánea por solicitud ordenando por instante e identidad. |

Los índices parciales limitan el conjunto indexado a los estados que usan las consultas. El plan puede preferir un escaneo secuencial con una semilla pequeña. Valida selectividad y costo de mantenimiento con datos representativos antes de añadir otros índices. [Índices parciales en PostgreSQL](https://www.postgresql.org/docs/16/indexes-partial.html)

## Fechas, vencimientos y resolución

Las columnas temporales usan `TIMESTAMPTZ`. PostgreSQL representa instantes absolutos y los muestra en la zona de la sesión. Usa UTC para la ejecución reproducible y convierte a la zona deseada en la capa que presenta los datos. La carga de prueba toma como referencia un único instante. [Tipos de fecha y hora](https://www.postgresql.org/docs/16/datatype-datetime.html)

- **Abiertas y pendientes.** Abierta equivale a `open`. Los pendientes incluyen `open` e `in_progress`. En el listado, el identificador desempata solicitudes con igual prioridad y fecha de alta.
- **Vencimiento.** Un pendiente vence cuando su `due_at` existe y es anterior al inicio de la consulta. Las solicitudes reabiertas vuelven a participar si siguen pendientes. Las solicitudes sin plazo quedan fuera del informe.
- **Resolución.** Mide el tiempo desde el alta hasta el primer registro `resolved` o `closed`. Un cierre directo cuenta y una reapertura conserva la primera resolución. Los clientes sin resoluciones aparecen con conteo cero y promedio `NULL`.
- **Historial y carga.** El último estado se toma de la instantánea más reciente. Si dos instantes coinciden, gana el ID de historial mayor. Los pendientes sin responsable quedan fuera del ranking. Los empates comparten posición densa y se presentan en orden de código.

## Auditoría transaccional

Al insertar, PostgreSQL toma la fecha y el actor de creación para inicializar `updated_at` y `updated_by_user_id`. El trigger registra la instantánea inicial. Para actualizar, el escritor de confianza asigna en la misma sentencia los campos de negocio, el actor de la sesión autenticada y `updated_at = greatest(updated_at, statement_timestamp())`. La semilla proporciona instantes explícitos para las transiciones históricas.

El trigger `AFTER UPDATE` añade una instantánea cuando la fila cambia. La escritura y su registro se confirman juntos. Una excepción del trigger o un rollback revierte ambos. PostgreSQL serializa las actualizaciones concurrentes de la misma fila y la identidad del historial resuelve los empates de instante. [Triggers en PostgreSQL](https://www.postgresql.org/docs/16/sql-createtrigger.html)

La función de auditoría usa permisos del propietario y un `search_path` fijo. Su ejecución directa está revocada a `PUBLIC`. En una integración futura, el rol escritor recibe permisos de escritura sobre solicitudes y permisos de lectura sobre el historial según sea necesario. La asignación del actor depende del escritor autenticado y el propietario conserva control administrativo sobre el historial. [Funciones con permisos del propietario](https://www.postgresql.org/docs/16/sql-createfunction.html)

## Ejecutar en una base aislada

Usa PostgreSQL 16 y `psql`. El ejemplo supone una instancia de pruebas ya iniciada en loopback, con un rol de prueba autorizado para crear bases. Ajusta el puerto y el rol a tu instancia de pruebas.

```sh
createdb -h 127.0.0.1 -p 55432 -U nexora_verify nexora_test
psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 55432 -U nexora_verify -d nexora_test -c "SET TIME ZONE 'UTC';" -f database/schema.sql -f database/seed.sql -f database/queries.sql
```

Ejecuta desde la raíz. El esquema y la semilla están destinados a una base nueva. Para repetirlos, crea otra base aislada. Usa datos y credenciales exclusivamente de prueba.

### Resultados esperados tras cargar la semilla

| Consulta | Resultado esperado |
| --- | --- |
| Abiertas | `NX-1041`, `NX-1042`, `NX-1047`, `NX-1046`, en ese orden. |
| Vencidas | `NX-1041`, `NX-1043`, `NX-1046`. La última figura sin responsable. |
| Resolución | Taller Boreal, 2 solicitudes y 24 h de promedio. Estudio Bruma, 1 y 4 h. Nodo Horizonte y Laboratorio Umbral, 0 y `NULL`. |
| Último estado | Ocho registros. `NX-1043` queda `in_progress` por el desempate del historial y `NX-1044` queda `closed` por cierre directo. |
| Carga | Plataformas y Mesa de ayuda comparten el primer puesto con 2 pendientes. Redes ocupa el segundo con 1. |

El informe temporal es una vista del momento de ejecución. El vencimiento futuro de la semilla cambia cuando pasa su plazo. El historial conserva referencias a los catálogos y muestra su nombre vigente al unirlos. El modelo conserva instantáneas y deja el archivado, la retención y la conciliación de escrituras concurrentes para el diseño de la API.
