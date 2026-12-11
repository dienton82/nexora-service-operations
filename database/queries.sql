-- 1. Solicitudes abiertas, de mayor a menor prioridad.
SELECT
    r.id,
    r.title,
    c.display_name AS customer,
    r.priority,
    r.status,
    u.display_name AS assigned_to,
    r.created_at
FROM nexora.support_requests AS r
JOIN nexora.customers AS c ON c.id = r.customer_id
LEFT JOIN nexora.support_users AS u ON u.id = r.assigned_to_user_id
WHERE r.status = 'open'
ORDER BY r.priority DESC, r.created_at DESC, r.id;

-- 2. Solicitudes pendientes cuyo plazo ya venció.
SELECT
    r.id,
    r.title,
    c.display_name AS customer,
    r.status,
    r.priority,
    u.display_name AS assigned_to,
    r.due_at
FROM nexora.support_requests AS r
JOIN nexora.customers AS c ON c.id = r.customer_id
LEFT JOIN nexora.support_users AS u ON u.id = r.assigned_to_user_id
WHERE r.status IN ('open', 'in_progress')
  AND r.due_at IS NOT NULL
  AND r.due_at < statement_timestamp()
ORDER BY r.due_at, r.id;

-- 3. Promedio hasta la primera resolución, incluido el cierre directo.
WITH first_resolution AS (
    SELECT request_id, min(changed_at) AS resolved_at
    FROM nexora.support_request_history
    WHERE status IN ('resolved', 'closed')
    GROUP BY request_id
)
SELECT
    c.code AS customer_code,
    c.display_name AS customer,
    count(f.resolved_at) AS resolved_request_count,
    avg(f.resolved_at - r.created_at) AS average_resolution_time
FROM nexora.customers AS c
LEFT JOIN nexora.support_requests AS r ON r.customer_id = c.id
LEFT JOIN first_resolution AS f ON f.request_id = r.id
GROUP BY c.id
ORDER BY c.code;

-- 4. Último estado registrado, con desempate por identidad del historial.
SELECT
    r.id,
    last_entry.status AS last_status,
    last_entry.changed_at AS recorded_at,
    last_entry.id AS history_id
FROM nexora.support_requests AS r
LEFT JOIN LATERAL (
    SELECT h.id, h.status, h.changed_at
    FROM nexora.support_request_history AS h
    WHERE h.request_id = r.id
    ORDER BY h.changed_at DESC, h.id DESC
    LIMIT 1
) AS last_entry ON true
ORDER BY r.id;

-- 5. Responsables con pendientes asignados, de mayor a menor carga.
SELECT
    dense_rank() OVER (ORDER BY count(*) DESC) AS load_rank,
    u.code AS assignee_code,
    u.display_name AS assigned_to,
    count(*) AS pending_count
FROM nexora.support_requests AS r
JOIN nexora.support_users AS u ON u.id = r.assigned_to_user_id
WHERE r.status IN ('open', 'in_progress')
  AND r.assigned_to_user_id IS NOT NULL
GROUP BY u.id
ORDER BY pending_count DESC, u.code;
