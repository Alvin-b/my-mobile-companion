-- Staff permission denials for the DEX console UI layer.
-- Only denials are stored ({ "pages": [...], "actions": [...] }), so this can
-- narrow a role's screens/actions but never widen them. Absence of a row means
-- full role access. Admins always have full access (enforced in the client).
--
-- Expected client contract (see src/legacy/desktop-renderer.ts UX layer):
--   GET  rest/v1/staff_permissions?employee_id=eq.<id>&select=*
--   POST rest/v1/staff_permissions?on_conflict=employee_id
--        { employee_id, permissions, updated_at }
--        with Prefer: resolution=merge-duplicates,return=representation

CREATE TABLE IF NOT EXISTS public.staff_permissions (
  employee_id UUID PRIMARY KEY REFERENCES public.employees(id) ON DELETE CASCADE,
  permissions JSONB NOT NULL DEFAULT '{"pages":[],"actions":[]}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.staff_permissions IS
  'Per-employee UI denials (pages/actions). Empty/missing row = full role access.';

-- Keep permissions object shape sane at the database level.
ALTER TABLE public.staff_permissions
  DROP CONSTRAINT IF EXISTS staff_permissions_shape_check;
ALTER TABLE public.staff_permissions
  ADD CONSTRAINT staff_permissions_shape_check CHECK (
    jsonb_typeof(permissions) = 'object'
    AND jsonb_typeof(COALESCE(permissions -> 'pages', '[]'::jsonb)) = 'array'
    AND jsonb_typeof(COALESCE(permissions -> 'actions', '[]'::jsonb)) = 'array'
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_permissions TO authenticated;
GRANT ALL ON public.staff_permissions TO service_role;

ALTER TABLE public.staff_permissions ENABLE ROW LEVEL SECURITY;

-- Staff can read their own row (client loads own denials on sign-in).
-- Admins can read/write every row (Staff screen permission switches).
DROP POLICY IF EXISTS staff_permissions_own_read ON public.staff_permissions;
DROP POLICY IF EXISTS staff_permissions_admin_all ON public.staff_permissions;
CREATE POLICY staff_permissions_own_read ON public.staff_permissions
  FOR SELECT TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR employee_id IN (SELECT e.id FROM public.employees e WHERE e.user_id = auth.uid())
  );
CREATE POLICY staff_permissions_admin_all ON public.staff_permissions
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Maintain updated_at like other tables (guarded: set_updated_at exists in this project).
DROP TRIGGER IF EXISTS trg_staff_permissions_updated ON public.staff_permissions;
CREATE TRIGGER trg_staff_permissions_updated
  BEFORE UPDATE ON public.staff_permissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
