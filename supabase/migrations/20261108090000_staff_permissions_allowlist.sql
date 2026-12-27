-- Allow-list staff permissions (DEXConsoledemo improvements).
--
-- The console UI now stores an explicit allow list per employee:
--   { "screens": [...], "actions": [...], "pages": [...] }
-- screens/actions say exactly what the person may see/do (switch-on
-- semantics in Staff & access). pages keeps the legacy denial list so
-- older builds reading the same row keep working. No row means the
-- role's default screens/actions. Admins always have full access.
--
-- This migration only relaxes the shape check from
-- 20261107090000_staff_permissions.sql so the new shape is accepted;
-- existing denial-only rows remain valid and are converted by the client.

ALTER TABLE public.staff_permissions
  DROP CONSTRAINT IF EXISTS staff_permissions_shape_check;
ALTER TABLE public.staff_permissions
  ADD CONSTRAINT staff_permissions_shape_check CHECK (
    jsonb_typeof(permissions) = 'object'
    AND jsonb_typeof(COALESCE(permissions -> 'pages', '[]'::jsonb)) = 'array'
    AND jsonb_typeof(COALESCE(permissions -> 'actions', '[]'::jsonb)) = 'array'
    AND jsonb_typeof(COALESCE(permissions -> 'screens', '[]'::jsonb)) = 'array'
  );

COMMENT ON TABLE public.staff_permissions IS
  'Per-employee UI access: allow list {screens, actions} plus legacy denial list {pages}. Empty/missing row = full role access.';
