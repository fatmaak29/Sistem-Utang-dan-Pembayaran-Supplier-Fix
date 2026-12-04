-- Add viewer accounts without changing existing ledger rows.
-- Inspect the live schema before running this migration. Read-only queries:
-- Storage is managed by Supabase separately; configure its private bucket and
-- policies through the Dashboard as described in README.md.
--
-- SELECT n.nspname AS schema_name, c.relname AS table_name,
--        c.relrowsecurity AS rls_enabled,
--        c.relforcerowsecurity AS force_rls,
--        CASE WHEN c.relrowsecurity THEN 'RLS enabled'
--             ELSE 'UNRESTRICTED: RLS disabled' END AS access_status,
--        has_table_privilege('anon', c.oid, 'SELECT') AS anon_can_select,
--        has_table_privilege('authenticated', c.oid, 'SELECT')
--            AS authenticated_can_select,
--        p.policyname, p.permissive, p.roles, p.cmd, p.qual, p.with_check
-- FROM pg_class c
-- JOIN pg_namespace n ON n.oid = c.relnamespace
-- LEFT JOIN pg_policies p
--   ON p.schemaname = n.nspname AND p.tablename = c.relname
-- WHERE n.nspname IN ('public', 'storage')
--   AND c.relkind IN ('r', 'p')
-- ORDER BY n.nspname, c.relname, p.policyname;
--
-- SELECT conname, pg_get_constraintdef(oid)
-- FROM pg_constraint
-- WHERE conrelid = to_regclass('public.user_roles') AND contype = 'c';
--
-- SELECT table_schema, table_name, grantee, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE grantee IN ('PUBLIC', 'anon', 'authenticated')
--   AND table_schema IN ('public', 'storage')
-- ORDER BY table_schema, table_name, grantee, privilege_type;
--
-- SELECT n.nspname AS schema_name, p.proname AS function_name,
--        pg_get_function_identity_arguments(p.oid) AS arguments,
--        p.prosecdef AS security_definer,
--        has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_can_execute,
--        has_function_privilege('authenticated', p.oid, 'EXECUTE')
--            AS authenticated_can_execute
-- FROM pg_proc p
-- JOIN pg_namespace n ON n.oid = p.pronamespace
-- WHERE n.nspname = 'public'
-- ORDER BY p.proname, arguments;
--
-- SELECT id, name, public
-- FROM storage.buckets
-- ORDER BY id;

BEGIN;

DO $$
BEGIN
    IF to_regclass('public.user_roles') IS NULL
       OR to_regclass('public.supplier') IS NULL
       OR to_regclass('public.utang') IS NULL
       OR to_regclass('public.pembayaran') IS NULL
       OR to_regclass('public.detail_pembayaran') IS NULL
       OR to_regclass('public.audit_logs') IS NULL
       OR to_regclass('auth.users') IS NULL THEN
        RAISE EXCEPTION
            'Migration dihentikan: skema tidak cocok. Periksa query inspeksi read-only di bagian atas file dan jalankan migration final proyek terlebih dahulu.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'user_roles'
          AND column_name = 'user_id'
    ) OR NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'user_roles'
          AND column_name = 'role'
    ) THEN
        RAISE EXCEPTION
            'Migration dihentikan: public.user_roles harus memiliki kolom user_id dan role.';
    END IF;
END;
$$;

DO $$
DECLARE
    v_constraint RECORD;
BEGIN
    FOR v_constraint IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.user_roles'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) ILIKE '%role%'
    LOOP
        EXECUTE format(
            'ALTER TABLE public.user_roles DROP CONSTRAINT %I',
            v_constraint.conname
        );
    END LOOP;
END;
$$;

ALTER TABLE public.user_roles
    ADD CONSTRAINT user_roles_role_check
    CHECK (role IN ('admin', 'staff', 'viewer'));

LOCK TABLE auth.users IN SHARE ROW EXCLUSIVE MODE;

-- Existing accounts without an explicit row were Pengelola under the old
-- default. Backfill them once before installing the new-user viewer trigger.
DO $$
BEGIN
    IF to_regprocedure('public.assign_viewer_role_on_auth_signup()') IS NULL THEN
        INSERT INTO public.user_roles (user_id, role)
        SELECT u.id, 'staff'
        FROM auth.users AS u
        ON CONFLICT (user_id) DO NOTHING;
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT COALESCE(
        (
            SELECT ur.role
            FROM public.user_roles AS ur
            WHERE ur.user_id = auth.uid()
        ),
        'viewer'
    );
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.assign_viewer_role_on_auth_signup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'viewer')
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.assign_viewer_role_on_auth_signup()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS assign_viewer_role_on_auth_signup ON auth.users;
CREATE TRIGGER assign_viewer_role_on_auth_signup
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.assign_viewer_role_on_auth_signup();

DO $$
DECLARE
    v_policy RECORD;
BEGIN
    FOR v_policy IN
        SELECT schemaname, tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN (
              'user_roles',
              'audit_logs',
              'supplier',
              'utang',
              'pembayaran',
              'detail_pembayaran'
          )
    LOOP
        EXECUTE format(
            'DROP POLICY %I ON %I.%I',
            v_policy.policyname,
            v_policy.schemaname,
            v_policy.tablename
        );
    END LOOP;
END;
$$;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.utang ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pembayaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.detail_pembayaran ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.user_roles FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_roles TO authenticated;
REVOKE ALL ON TABLE public.audit_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.audit_logs TO authenticated;

REVOKE ALL ON TABLE
    public.supplier,
    public.utang,
    public.pembayaran,
    public.detail_pembayaran
FROM PUBLIC, anon;
REVOKE INSERT, UPDATE, DELETE ON TABLE
    public.supplier,
    public.utang,
    public.pembayaran,
    public.detail_pembayaran
FROM authenticated;
GRANT SELECT ON TABLE
    public.supplier,
    public.utang,
    public.pembayaran,
    public.detail_pembayaran
TO authenticated;
GRANT INSERT, UPDATE ON TABLE public.supplier TO authenticated;

CREATE POLICY user_roles_self_or_admin_select
ON public.user_roles FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.current_user_role() = 'admin');
CREATE POLICY user_roles_admin_manage
ON public.user_roles FOR ALL TO authenticated
USING (public.current_user_role() = 'admin')
WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY audit_logs_admin_select
ON public.audit_logs FOR SELECT TO authenticated
USING (public.current_user_role() = 'admin');
CREATE POLICY audit_logs_admin_guard
ON public.audit_logs AS RESTRICTIVE FOR ALL TO authenticated
USING (public.current_user_role() = 'admin')
WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY supplier_role_select
ON public.supplier FOR SELECT TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY supplier_role_insert
ON public.supplier FOR INSERT TO authenticated
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY supplier_role_update
ON public.supplier FOR UPDATE TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'))
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY supplier_role_guard
ON public.supplier AS RESTRICTIVE FOR ALL TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'))
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));

CREATE POLICY utang_role_select
ON public.utang FOR SELECT TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY utang_role_insert
ON public.utang FOR INSERT TO authenticated
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY utang_role_update
ON public.utang FOR UPDATE TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'))
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY utang_role_guard
ON public.utang AS RESTRICTIVE FOR ALL TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'))
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));

CREATE POLICY pembayaran_role_select
ON public.pembayaran FOR SELECT TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY pembayaran_role_insert
ON public.pembayaran FOR INSERT TO authenticated
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY pembayaran_role_update
ON public.pembayaran FOR UPDATE TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'))
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY pembayaran_role_guard
ON public.pembayaran AS RESTRICTIVE FOR ALL TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'))
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));

CREATE POLICY detail_role_select
ON public.detail_pembayaran FOR SELECT TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY detail_role_insert
ON public.detail_pembayaran FOR INSERT TO authenticated
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY detail_role_update
ON public.detail_pembayaran FOR UPDATE TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'))
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY detail_role_guard
ON public.detail_pembayaran AS RESTRICTIVE FOR ALL TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'))
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));

-- Do not alter storage.objects here: Supabase owns it as
-- supabase_storage_admin, not as the SQL Editor's postgres role. Configure
-- the private bucket and role-scoped Storage policies through the Dashboard.

-- Keep existing RPC write paths while ensuring only authenticated callers can
-- invoke them; each RPC also checks current_user_role internally.
REVOKE ALL ON FUNCTION public.catat_utang(BIGINT, DATE, DATE, NUMERIC, TEXT, TEXT)
FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.perbarui_utang(BIGINT, BIGINT, DATE, DATE, NUMERIC, TEXT, TEXT)
FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.catat_pembayaran(BIGINT, DATE, VARCHAR, NUMERIC, TEXT, TEXT, TEXT)
FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.batal_pembayaran(BIGINT, TEXT)
FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.batal_utang(BIGINT, TEXT)
FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.ubah_status_supplier(BIGINT, BOOLEAN, TEXT)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.catat_utang(BIGINT, DATE, DATE, NUMERIC, TEXT, TEXT)
TO authenticated;
GRANT EXECUTE ON FUNCTION public.perbarui_utang(BIGINT, BIGINT, DATE, DATE, NUMERIC, TEXT, TEXT)
TO authenticated;
GRANT EXECUTE ON FUNCTION public.catat_pembayaran(BIGINT, DATE, VARCHAR, NUMERIC, TEXT, TEXT, TEXT)
TO authenticated;
GRANT EXECUTE ON FUNCTION public.batal_pembayaran(BIGINT, TEXT)
TO authenticated;
GRANT EXECUTE ON FUNCTION public.batal_utang(BIGINT, TEXT)
TO authenticated;
GRANT EXECUTE ON FUNCTION public.ubah_status_supplier(BIGINT, BOOLEAN, TEXT)
TO authenticated;

REVOKE ALL ON FUNCTION public.perbarui_utang(BIGINT, BIGINT, DATE, DATE, NUMERIC)
FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.catat_pembayaran(BIGINT, DATE, VARCHAR, NUMERIC)
FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.hapus_pembayaran(BIGINT)
FROM PUBLIC, anon, authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
