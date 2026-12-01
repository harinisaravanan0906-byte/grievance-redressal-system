/*
# Create grievance redressal system tables

1. New Tables
- `grievances`: one row per submitted complaint.
  - `id` (uuid, primary key)
  - `ticket_code` (text, unique, not null) - short public code like "GRV-A1B2C3" used to track a grievance
  - `title` (text, not null) - short summary of the complaint
  - `description` (text, not null) - full details
  - `category` (text, not null) - e.g. infrastructure, water, sanitation, electricity, staff conduct, other
  - `priority` (text, not null, default 'medium') - low, medium, high
  - `submitter_name` (text, not null)
  - `submitter_email` (text, not null)
  - `status` (text, not null, default 'submitted') - submitted, in_review, in_progress, resolved, rejected
  - `created_at`, `updated_at` (timestamps)
- `grievance_updates`: chronological log of status changes and notes per grievance.
  - `id` (uuid, primary key)
  - `grievance_id` (uuid, foreign key to grievances, cascade delete)
  - `status` (text, not null) - status at the time of the update
  - `note` (text, not null) - message shown to the complainant
  - `created_at` (timestamp)

2. Functions
- `track_grievance(p_ticket_code text)` returns the grievance plus its updates as JSON, for the public tracking flow.
- `add_grievance_update(p_ticket_code text, p_status text, p_note text)` appends a status update to a grievance (staff workflow).
- `grievance_stats()` returns aggregate counts for the public dashboard.

3. Security
- Enable RLS on both tables.
- Grant INSERT (allowed columns only) on `grievances` to anon + authenticated; no direct SELECT: reading happens only through `track_grievance`, so personal details are not publicly listable.
- No direct grants on `grievance_updates`: access only through the functions.
- Functions are SECURITY DEFINER with pinned search_path; EXECUTE granted only to anon + authenticated and revoked from PUBLIC.
- `updated_at` is maintained by trigger; a trigger inserts the initial "submitted" update automatically.
*/

CREATE TABLE IF NOT EXISTS grievances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code text UNIQUE NOT NULL DEFAULT 'GRV-' || upper(substr(md5(random()::text), 1, 6)),
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  priority text NOT NULL DEFAULT 'medium',
  submitter_name text NOT NULL,
  submitter_email text NOT NULL,
  status text NOT NULL DEFAULT 'submitted',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS grievance_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grievance_id uuid NOT NULL REFERENCES grievances(id) ON DELETE CASCADE,
  status text NOT NULL,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_grievances_ticket_code ON grievances (upper(ticket_code));
CREATE INDEX IF NOT EXISTS idx_grievance_updates_grievance_id ON grievance_updates (grievance_id, created_at);

ALTER TABLE grievances ENABLE ROW LEVEL SECURITY;
ALTER TABLE grievance_updates ENABLE ROW LEVEL SECURITY;

GRANT INSERT (ticket_code, title, description, category, priority, submitter_name, submitter_email)
  ON grievances TO anon, authenticated;

DROP POLICY IF EXISTS "anon_insert_grievances" ON grievances;
CREATE POLICY "anon_insert_grievances" ON grievances
FOR INSERT TO anon, authenticated
WITH CHECK (true);

CREATE OR REPLACE FUNCTION set_grievance_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_grievances_updated_at ON grievances;
CREATE TRIGGER trg_grievances_updated_at
BEFORE UPDATE ON grievances
FOR EACH ROW EXECUTE FUNCTION set_grievance_updated_at();

CREATE OR REPLACE FUNCTION create_initial_grievance_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO grievance_updates (grievance_id, status, note)
  VALUES (NEW.id, NEW.status, 'Grievance received. Our redressal team will review it and post updates here.');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_grievances_initial_update ON grievances;
CREATE TRIGGER trg_grievances_initial_update
AFTER INSERT ON grievances
FOR EACH ROW EXECUTE FUNCTION create_initial_grievance_update();

CREATE OR REPLACE FUNCTION track_grievance(p_ticket_code text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  g grievances%ROWTYPE;
  v_updates json;
BEGIN
  SELECT * INTO g FROM grievances WHERE upper(ticket_code) = upper(trim(p_ticket_code));
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT coalesce(
    json_agg(
      json_build_object(
        'id', u.id,
        'status', u.status,
        'note', u.note,
        'createdAt', u.created_at
      ) ORDER BY u.created_at
    ),
    '[]'::json
  ) INTO v_updates
  FROM grievance_updates u
  WHERE u.grievance_id = g.id;

  RETURN json_build_object(
    'id', g.id,
    'ticketCode', g.ticket_code,
    'title', g.title,
    'description', g.description,
    'category', g.category,
    'priority', g.priority,
    'submitterName', g.submitter_name,
    'status', g.status,
    'createdAt', g.created_at,
    'updatedAt', g.updated_at,
    'updates', v_updates
  );
END;
$$;

CREATE OR REPLACE FUNCTION add_grievance_update(p_ticket_code text, p_status text, p_note text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  g grievances%ROWTYPE;
BEGIN
  SELECT * INTO g FROM grievances WHERE upper(ticket_code) = upper(trim(p_ticket_code));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Grievance not found';
  END IF;

  IF p_status NOT IN ('submitted', 'in_review', 'in_progress', 'resolved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;

  INSERT INTO grievance_updates (grievance_id, status, note)
  VALUES (g.id, p_status, p_note);

  UPDATE grievances SET status = p_status WHERE id = g.id;

  RETURN json_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION grievance_stats()
RETURNS json
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT json_build_object(
    'total', count(*),
    'open', count(*) FILTER (WHERE status IN ('submitted', 'in_review', 'in_progress')),
    'resolved', count(*) FILTER (WHERE status IN ('resolved')),
    'rejected', count(*) FILTER (WHERE status IN ('rejected'))
  )
  FROM grievances;
$$;

REVOKE EXECUTE ON FUNCTION track_grievance(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION add_grievance_update(text, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION grievance_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION track_grievance(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION add_grievance_update(text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION grievance_stats() TO anon, authenticated;