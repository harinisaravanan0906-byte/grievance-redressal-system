/*
# Add staff passcode gate to grievance updates

1. New Tables
- `staff_settings`: single-row table holding the staff console passcode (not exposed to the Data API; no grants).

2. Modified Functions
- `add_grievance_update` now requires a matching staff passcode before it will record a status change.
- `verify_staff_passcode(p_passcode text)` returns whether a passcode is valid, so the staff console can check it before showing.

3. Security
- `staff_settings` has RLS enabled and no grants, so the passcode is never readable by any client role; it is only compared inside SECURITY DEFINER functions.
- No changes to public tracking: `track_grievance` stays readable with a ticket code only.
*/

CREATE TABLE IF NOT EXISTS staff_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  staff_passcode text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE staff_settings ENABLE ROW LEVEL SECURITY;

INSERT INTO staff_settings (id, staff_passcode)
VALUES (1, 'grievance-admin-2026')
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION verify_staff_passcode(p_passcode text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM staff_settings WHERE staff_passcode = p_passcode);
$$;

CREATE OR REPLACE FUNCTION add_grievance_update(p_ticket_code text, p_status text, p_note text, p_passcode text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  g grievances%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM staff_settings WHERE staff_passcode = p_passcode) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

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

REVOKE ALL ON staff_settings FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION verify_staff_passcode(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION verify_staff_passcode(text) TO anon, authenticated;