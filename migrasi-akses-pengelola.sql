-- Migration kebijakan RLS untuk instalasi lama.
-- Jalankan migrasi-final-debugging.sql setelah file ini untuk aturan RPC final,
-- hak akses transaksi terkunci, void, supplier aktif/nonaktif, dan Storage.
BEGIN;

DO $$
BEGIN
    IF to_regprocedure('public.catat_utang(bigint,date,date,numeric,text,text)') IS NOT NULL THEN
        RAISE EXCEPTION
            'Migration ini harus dijalankan sebelum migrasi-final-debugging.sql.';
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
            SELECT role
            FROM public.user_roles
            WHERE user_id = auth.uid()
        ),
        'staff'
    );
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

DROP POLICY IF EXISTS "supplier_select" ON public.supplier;
DROP POLICY IF EXISTS "supplier_insert" ON public.supplier;
DROP POLICY IF EXISTS "supplier_update" ON public.supplier;
DROP POLICY IF EXISTS "supplier_delete" ON public.supplier;
DROP POLICY IF EXISTS "supplier_admin_all" ON public.supplier;
DROP POLICY IF EXISTS "supplier_anon_all" ON public.supplier;
DROP POLICY IF EXISTS "supplier_authenticated_all" ON public.supplier;
DROP POLICY IF EXISTS "supplier_role_select" ON public.supplier;
DROP POLICY IF EXISTS "supplier_role_insert" ON public.supplier;
DROP POLICY IF EXISTS "supplier_role_update" ON public.supplier;
DROP POLICY IF EXISTS "supplier_role_delete" ON public.supplier;

CREATE POLICY "supplier_role_select" ON public.supplier
FOR SELECT TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY "supplier_role_insert" ON public.supplier
FOR INSERT TO authenticated
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY "supplier_role_update" ON public.supplier
FOR UPDATE TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'))
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));

DROP POLICY IF EXISTS "utang_select" ON public.utang;
DROP POLICY IF EXISTS "utang_insert" ON public.utang;
DROP POLICY IF EXISTS "utang_update" ON public.utang;
DROP POLICY IF EXISTS "utang_delete" ON public.utang;
DROP POLICY IF EXISTS "utang_admin_all" ON public.utang;
DROP POLICY IF EXISTS "utang_anon_all" ON public.utang;
DROP POLICY IF EXISTS "utang_authenticated_all" ON public.utang;
DROP POLICY IF EXISTS "utang_role_select" ON public.utang;
DROP POLICY IF EXISTS "utang_role_insert" ON public.utang;
DROP POLICY IF EXISTS "utang_role_update" ON public.utang;
DROP POLICY IF EXISTS "utang_role_delete" ON public.utang;

CREATE POLICY "utang_role_select" ON public.utang
FOR SELECT TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY "utang_role_insert" ON public.utang
FOR INSERT TO authenticated
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY "utang_role_update" ON public.utang
FOR UPDATE TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'))
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));

DROP POLICY IF EXISTS "pembayaran_select" ON public.pembayaran;
DROP POLICY IF EXISTS "pembayaran_insert" ON public.pembayaran;
DROP POLICY IF EXISTS "pembayaran_update" ON public.pembayaran;
DROP POLICY IF EXISTS "pembayaran_delete" ON public.pembayaran;
DROP POLICY IF EXISTS "pembayaran_admin_all" ON public.pembayaran;
DROP POLICY IF EXISTS "pembayaran_anon_all" ON public.pembayaran;
DROP POLICY IF EXISTS "pembayaran_authenticated_all" ON public.pembayaran;
DROP POLICY IF EXISTS "pembayaran_role_select" ON public.pembayaran;
DROP POLICY IF EXISTS "pembayaran_role_insert" ON public.pembayaran;
DROP POLICY IF EXISTS "pembayaran_role_update" ON public.pembayaran;
DROP POLICY IF EXISTS "pembayaran_role_delete" ON public.pembayaran;

CREATE POLICY "pembayaran_role_select" ON public.pembayaran
FOR SELECT TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY "pembayaran_role_insert" ON public.pembayaran
FOR INSERT TO authenticated
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY "pembayaran_role_update" ON public.pembayaran
FOR UPDATE TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'))
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));

DROP POLICY IF EXISTS "detail_select" ON public.detail_pembayaran;
DROP POLICY IF EXISTS "detail_insert" ON public.detail_pembayaran;
DROP POLICY IF EXISTS "detail_update" ON public.detail_pembayaran;
DROP POLICY IF EXISTS "detail_delete" ON public.detail_pembayaran;
DROP POLICY IF EXISTS "detail_admin_all" ON public.detail_pembayaran;
DROP POLICY IF EXISTS "detail_anon_all" ON public.detail_pembayaran;
DROP POLICY IF EXISTS "detail_authenticated_all" ON public.detail_pembayaran;
DROP POLICY IF EXISTS "detail_role_select" ON public.detail_pembayaran;
DROP POLICY IF EXISTS "detail_role_insert" ON public.detail_pembayaran;
DROP POLICY IF EXISTS "detail_role_update" ON public.detail_pembayaran;
DROP POLICY IF EXISTS "detail_role_delete" ON public.detail_pembayaran;

CREATE POLICY "detail_role_select" ON public.detail_pembayaran
FOR SELECT TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY "detail_role_insert" ON public.detail_pembayaran
FOR INSERT TO authenticated
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
CREATE POLICY "detail_role_update" ON public.detail_pembayaran
FOR UPDATE TO authenticated
USING (public.current_user_role() IN ('admin', 'staff'))
WITH CHECK (public.current_user_role() IN ('admin', 'staff'));
REVOKE DELETE ON TABLE
    public.supplier,
    public.utang,
    public.pembayaran,
    public.detail_pembayaran
FROM authenticated;

COMMIT;
