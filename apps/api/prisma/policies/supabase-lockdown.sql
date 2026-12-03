-- ===========================================================================
-- Event Platform — close the Supabase Data API
-- ===========================================================================
-- Supabase grants its REST roles (`anon`, `authenticated`) rights on every table
-- of `public`. This platform uses Supabase as a database only, so those rights
-- would expose tables without row-level security (users, sessions) to anyone
-- holding the public project key. Idempotent; a no-op where the roles do not exist.
-- Run as the migration owner: npm run db:lockdown
-- ===========================================================================
DO $$
DECLARE
  api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', api_role);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', api_role);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', api_role);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', api_role);
    END IF;
  END LOOP;
END
$$;
