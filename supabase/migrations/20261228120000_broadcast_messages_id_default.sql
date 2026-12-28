-- Fix announcement sends failing with:
--   null value in column "id" of relation "broadcast_messages" violates not-null constraint
--
-- broadcast_messages.id is a text primary key with no default (created in
-- 20260722055346), so any insert that omits id fails. The desktop renderer now
-- sends an explicit BC-... id, and this default protects every other client
-- (mobile/web/manual inserts) the same way other tables use gen_random_uuid().
-- Existing rows are untouched: the default only applies to new inserts that
-- do not provide an id.

ALTER TABLE public.broadcast_messages
  ALTER COLUMN id SET DEFAULT ('BC-' || gen_random_uuid()::text);

-- Keep the generated TypeScript types honest: id is no longer required on insert.
COMMENT ON COLUMN public.broadcast_messages.id IS
  'Text primary key. App sends BC-<timestamp>-<random>; DB default BC-<uuid> when omitted.';
