# ADR 0001. Reglas de solicitudes y API simulada

## Contexto

La evaluación enumera estados y prioridades, pide confirmar los cambios y exige consultas SQL de vencimiento y resolución. El modelo base carece de fecha límite y la evaluación deja abiertos el orden exacto y las transiciones.

## Decisión

- Crear solicitudes en `open`. Permitir cambios a cualquiera de los cuatro estados válidos. Distinguir `open` como abierta e incluir `in_progress` al agrupar pendientes. Sumar `resolved` y `closed` en el indicador de finalizadas.
- Ordenar por `createdAt` o por el rango `low`, `medium`, `high`, `critical`. Si se ordena por prioridad, desempatar por fecha reciente y luego por identificador. Aplicar la consulta antes de paginar y calcular los indicadores sobre el conjunto completo.
- Enviar la creación una sola vez por activación y pedir confirmación explícita para editar. Aceptar `assignedTo: null` para retirar la asignación. Conservar los borradores de formulario ante una respuesta fallida o una pérdida de red. Desactivar los reintentos automáticos de escrituras.
- Persistir el conjunto ficticio del mock en el navegador. Restablecerlo mediante confirmación. Aplicar las fallas simuladas a la siguiente operación elegida y mantener la latencia y las fallas como configuración de la sesión.
- Para la futura entrega SQL, usar un `due_at` opcional. Una solicitud vence cuando sigue pendiente y su fecha límite ya pasó. Medir la resolución hasta la primera entrada en `resolved` o `closed`, incluso si se reabre posteriormente.

## Consecuencias

Los indicadores se actualizan al confirmar cambios. La confirmación en cliente previene envíos simultáneos dentro del formulario. Una API real debe definir idempotencia para resolver el caso de una escritura que se aplicó antes de perder la conexión. La simulación no reemplaza la autorización, la auditoría ni la persistencia del servidor.
