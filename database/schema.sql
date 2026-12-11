BEGIN;

CREATE SCHEMA nexora;

CREATE TYPE nexora.request_status AS ENUM ('open', 'in_progress', 'resolved', 'closed');
CREATE TYPE nexora.request_priority AS ENUM ('low', 'medium', 'high', 'critical');

CREATE TABLE nexora.customers (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code text NOT NULL UNIQUE CHECK (btrim(code) <> ''),
    display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 2 AND 80),
    created_at timestamptz NOT NULL DEFAULT statement_timestamp()
);

CREATE TABLE nexora.support_users (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code text NOT NULL UNIQUE CHECK (btrim(code) <> ''),
    display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 2 AND 80),
    created_at timestamptz NOT NULL DEFAULT statement_timestamp()
);

CREATE TABLE nexora.support_requests (
    id text PRIMARY KEY CHECK (btrim(id) <> ''),
    title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 4 AND 100),
    description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 12 AND 2000),
    customer_id bigint NOT NULL REFERENCES nexora.customers (id) ON DELETE RESTRICT,
    priority nexora.request_priority NOT NULL,
    status nexora.request_status NOT NULL DEFAULT 'open',
    assigned_to_user_id bigint REFERENCES nexora.support_users (id) ON DELETE RESTRICT,
    due_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
    created_by_user_id bigint NOT NULL REFERENCES nexora.support_users (id) ON DELETE RESTRICT,
    updated_at timestamptz NOT NULL,
    updated_by_user_id bigint NOT NULL REFERENCES nexora.support_users (id) ON DELETE RESTRICT,
    CONSTRAINT request_update_after_creation CHECK (updated_at >= created_at),
    CONSTRAINT request_due_after_creation CHECK (due_at IS NULL OR due_at >= created_at)
);

CREATE TABLE nexora.support_request_history (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    request_id text NOT NULL REFERENCES nexora.support_requests (id) ON DELETE RESTRICT,
    changed_at timestamptz NOT NULL,
    changed_by_user_id bigint NOT NULL REFERENCES nexora.support_users (id) ON DELETE RESTRICT,
    title text NOT NULL,
    description text NOT NULL,
    customer_id bigint NOT NULL REFERENCES nexora.customers (id) ON DELETE RESTRICT,
    priority nexora.request_priority NOT NULL,
    status nexora.request_status NOT NULL,
    assigned_to_user_id bigint REFERENCES nexora.support_users (id) ON DELETE RESTRICT,
    due_at timestamptz
);

CREATE FUNCTION nexora.prepare_support_request_write()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, pg_temp
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.status <> 'open' THEN
            RAISE EXCEPTION USING ERRCODE = '23514',
                MESSAGE = 'Una solicitud nueva debe comenzar en el estado open';
        END IF;

        NEW.updated_at := NEW.created_at;
        NEW.updated_by_user_id := NEW.created_by_user_id;
    ELSE
        IF (NEW.id, NEW.created_at, NEW.created_by_user_id)
            IS DISTINCT FROM (OLD.id, OLD.created_at, OLD.created_by_user_id) THEN
            RAISE EXCEPTION USING ERRCODE = '23514',
                MESSAGE = 'El identificador, la fecha y el actor de creación son inmutables';
        END IF;

        IF NEW.updated_at < OLD.updated_at THEN
            RAISE EXCEPTION USING ERRCODE = '23514',
                MESSAGE = 'La fecha de actualización no puede retroceder';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE FUNCTION nexora.record_support_request_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
BEGIN
    INSERT INTO nexora.support_request_history (
        request_id, changed_at, changed_by_user_id, title, description,
        customer_id, priority, status, assigned_to_user_id, due_at
    ) VALUES (
        NEW.id, NEW.updated_at, NEW.updated_by_user_id, NEW.title, NEW.description,
        NEW.customer_id, NEW.priority, NEW.status, NEW.assigned_to_user_id, NEW.due_at
    );
    RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION nexora.record_support_request_history() FROM PUBLIC;

CREATE TRIGGER prepare_support_request_write
BEFORE INSERT OR UPDATE ON nexora.support_requests
FOR EACH ROW
EXECUTE FUNCTION nexora.prepare_support_request_write();

CREATE TRIGGER record_support_request_creation
AFTER INSERT ON nexora.support_requests
FOR EACH ROW
EXECUTE FUNCTION nexora.record_support_request_history();

CREATE TRIGGER record_support_request_update
AFTER UPDATE ON nexora.support_requests
FOR EACH ROW
WHEN (OLD.* IS DISTINCT FROM NEW.*)
EXECUTE FUNCTION nexora.record_support_request_history();

-- Orden del listado de abiertas, con desempates reproducibles.
CREATE INDEX support_requests_open_priority_idx
    ON nexora.support_requests (priority DESC, created_at DESC, id)
    WHERE status = 'open';

-- Escaneo por fecha solo entre pendientes con vencimiento definido.
CREATE INDEX support_requests_pending_due_idx
    ON nexora.support_requests (due_at, id)
    WHERE due_at IS NOT NULL AND status IN ('open', 'in_progress');

-- Agrupación de carga actual por responsable.
CREATE INDEX support_requests_pending_assignee_idx
    ON nexora.support_requests (assigned_to_user_id)
    WHERE assigned_to_user_id IS NOT NULL AND status IN ('open', 'in_progress');

-- Unión de clientes con solicitudes para el informe de resolución.
CREATE INDEX support_requests_customer_idx ON nexora.support_requests (customer_id);

-- Búsqueda del último registro por solicitud, incluso si coinciden las fechas.
CREATE INDEX support_request_history_latest_idx
    ON nexora.support_request_history (request_id, changed_at DESC, id DESC);

COMMIT;
