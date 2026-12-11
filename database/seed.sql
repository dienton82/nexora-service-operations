BEGIN;
SET LOCAL TIME ZONE 'UTC';

INSERT INTO nexora.customers (code, display_name, created_at)
SELECT c.code, c.display_name, transaction_timestamp() - interval '30 days'
FROM (VALUES
    ('boreal', 'Taller Boreal'),
    ('bruma', 'Estudio Bruma'),
    ('horizonte', 'Nodo Horizonte'),
    ('umbral', 'Laboratorio Umbral')
) AS c (code, display_name);

INSERT INTO nexora.support_users (code, display_name, created_at)
SELECT u.code, u.display_name, transaction_timestamp() - interval '30 days'
FROM (VALUES
    ('platforms', 'Equipo de plataformas'),
    ('service_desk', 'Mesa de ayuda'),
    ('networks', 'Equipo de redes'),
    ('security', 'Equipo de seguridad')
) AS u (code, display_name);

-- Todas las fechas parten del mismo instante para reproducir duraciones y empates.
WITH fixtures (id, title, description, customer_code, priority, assignee_code, age, deadline_offset) AS (
    VALUES
        ('NX-1041', 'Acceso intermitente al portal',
         'El portal de ensayo rechaza el acceso desde la red interna.',
         'boreal', 'critical', 'platforms', interval '72 hours', interval '-24 hours'),
        ('NX-1042', 'Sincronización detenida en terminales',
         'La precarga del inventario ficticio permanece en espera.',
         'bruma', 'critical', 'service_desk', interval '72 hours', NULL),
        ('NX-1043', 'Restauración de una carpeta compartida',
         'La carpeta de pruebas volvió a desaparecer después de recuperarla.',
         'boreal', 'high', 'platforms', interval '96 hours', interval '-24 hours'),
        ('NX-1044', 'Ajuste de alertas del panel',
         'Se confirmó que las notificaciones quedaron agrupadas.',
         'boreal', 'medium', NULL, interval '120 hours', interval '-72 hours'),
        ('NX-1045', 'Conexión inestable en red de invitados',
         'Los dispositivos de ensayo se desconectan al cambiar de sala.',
         'bruma', 'high', 'service_desk', interval '48 hours', interval '7 days'),
        ('NX-1046', 'Cola de impresión sin respuesta',
         'La impresora de pruebas conserva trabajos pendientes del turno.',
         'umbral', 'low', NULL, interval '24 hours', interval '-3 hours'),
        ('NX-1047', 'Cambio de red en sala de demostración',
         'Se requiere mover una terminal al segmento aislado de pruebas.',
         'umbral', 'medium', 'networks', interval '26 hours', NULL),
        ('NX-1048', 'Verificación del registro de eventos',
         'La prueba de auditoría confirmó la recepción de eventos de ensayo.',
         'bruma', 'medium', 'networks', interval '48 hours', NULL)
)
INSERT INTO nexora.support_requests (
    id, title, description, customer_id, priority, assigned_to_user_id, due_at, created_at, created_by_user_id
)
SELECT
    f.id, f.title, f.description, c.id, f.priority::nexora.request_priority, u.id,
    transaction_timestamp() + f.deadline_offset,
    transaction_timestamp() - f.age, actor.id
FROM fixtures AS f
JOIN nexora.customers AS c ON c.code = f.customer_code
LEFT JOIN nexora.support_users AS u ON u.code = f.assignee_code
CROSS JOIN nexora.support_users AS actor
WHERE actor.code = 'service_desk';

WITH transitions (request_id, status, age) AS (
    VALUES
        ('NX-1043', 'resolved', interval '84 hours'),
        ('NX-1044', 'closed', interval '84 hours'),
        ('NX-1045', 'in_progress', interval '24 hours'),
        ('NX-1048', 'resolved', interval '44 hours')
)
UPDATE nexora.support_requests AS r
SET status = t.status::nexora.request_status,
    updated_at = transaction_timestamp() - t.age,
    updated_by_user_id = actor.id
FROM transitions AS t
CROSS JOIN nexora.support_users AS actor
WHERE r.id = t.request_id AND actor.code = 'security';

-- La reapertura comparte fecha con la resolución. El id del historial fija el orden.
UPDATE nexora.support_requests AS r
SET status = 'in_progress',
    updated_at = transaction_timestamp() - interval '84 hours',
    updated_by_user_id = actor.id
FROM nexora.support_users AS actor
WHERE r.id = 'NX-1043' AND actor.code = 'platforms';

COMMIT;
