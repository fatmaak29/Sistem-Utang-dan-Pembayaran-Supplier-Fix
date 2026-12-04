-- =========================================================
-- MIGRATION PENYEMPURNAAN SIA
-- PT FATMA FURNITURE
-- Jalankan sekali melalui Supabase SQL Editor.
-- Migration ini digantikan oleh migrasi-final-debugging.sql; jangan jalankan setelah final.
-- Tidak menghapus tabel atau data lama.
-- =========================================================

BEGIN;

DO $$
BEGIN
    IF to_regprocedure('public.catat_utang(bigint,date,date,numeric,text,text)') IS NOT NULL THEN
        RAISE EXCEPTION
            'Migration ini sudah digantikan oleh migrasi-final-debugging.sql dan tidak boleh dijalankan setelahnya.';
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.validasi_utang_transaksi()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_sudah_dibayar NUMERIC(15,2);
BEGIN
    IF NEW.jumlah_utang IS NULL OR NEW.jumlah_utang <= 0 THEN
        RAISE EXCEPTION 'Jumlah utang harus lebih besar dari nol.';
    END IF;
    IF NEW.tanggal_utang IS NULL THEN
        RAISE EXCEPTION 'Tanggal utang wajib diisi.';
    END IF;
    IF NEW.nomor_invoice IS NOT NULL
       AND TG_OP = 'INSERT'
       AND EXISTS (
            SELECT 1 FROM public.utang u
            WHERE u.id_supplier = NEW.id_supplier
              AND u.dibatalkan_at IS NULL
              AND u.id_utang <> COALESCE(NEW.id_utang, -1)
              AND UPPER(BTRIM(u.nomor_invoice)) = UPPER(BTRIM(NEW.nomor_invoice))
       ) THEN
        RAISE EXCEPTION 'Nomor invoice sudah digunakan untuk supplier yang sama.';
    END IF;
    IF NEW.jatuh_tempo IS NOT NULL AND NEW.jatuh_tempo < NEW.tanggal_utang THEN
        RAISE EXCEPTION 'Tanggal jatuh tempo tidak boleh lebih awal daripada tanggal utang.';
    END IF;
    IF NEW.dibatalkan_at IS NULL THEN
        SELECT COALESCE(SUM(d.jumlah_bayar), 0)
        INTO v_sudah_dibayar
        FROM public.detail_pembayaran d
        WHERE d.id_utang = NEW.id_utang
          AND d.dibatalkan_at IS NULL;
        IF NEW.jumlah_utang < v_sudah_dibayar THEN
            RAISE EXCEPTION 'Jumlah utang tidak boleh lebih kecil daripada total pembayaran.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validasi_utang ON public.utang;
CREATE TRIGGER trg_validasi_utang
BEFORE INSERT OR UPDATE ON public.utang
FOR EACH ROW EXECUTE FUNCTION public.validasi_utang_transaksi();

CREATE OR REPLACE FUNCTION public.validasi_detail_pembayaran()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_utang public.utang%ROWTYPE;
    v_sudah_dibayar NUMERIC(15,2);
    v_header public.pembayaran%ROWTYPE;
BEGIN
    IF NEW.jumlah_bayar IS NULL OR NEW.jumlah_bayar <= 0 THEN
        RAISE EXCEPTION 'Nominal pembayaran harus lebih besar dari nol.';
    END IF;
    SELECT * INTO v_utang
    FROM public.utang
    WHERE id_utang = NEW.id_utang
      AND dibatalkan_at IS NULL
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utang tidak ditemukan atau sudah dibatalkan.';
    END IF;
    SELECT * INTO v_header
    FROM public.pembayaran
    WHERE id_pembayaran = NEW.id_pembayaran
    FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Header pembayaran tidak ditemukan.';
    END IF;
    IF v_header.tanggal_pembayaran < v_utang.tanggal_utang THEN
        RAISE EXCEPTION 'Tanggal pembayaran tidak boleh lebih awal daripada tanggal pengakuan utang.';
    END IF;
    SELECT COALESCE(SUM(d.jumlah_bayar), 0)
    INTO v_sudah_dibayar
    FROM public.detail_pembayaran d
    WHERE d.id_utang = NEW.id_utang
      AND d.dibatalkan_at IS NULL
      AND d.id_detail <> COALESCE(NEW.id_detail, -1);
    IF v_sudah_dibayar + NEW.jumlah_bayar > v_utang.jumlah_utang THEN
        RAISE EXCEPTION 'Nominal pembayaran melebihi sisa utang.';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validasi_detail_pembayaran ON public.detail_pembayaran;
CREATE TRIGGER trg_validasi_detail_pembayaran
BEFORE INSERT OR UPDATE ON public.detail_pembayaran
FOR EACH ROW EXECUTE FUNCTION public.validasi_detail_pembayaran();

ALTER TABLE public.utang
    ADD COLUMN IF NOT EXISTS nomor_invoice TEXT,
    ADD COLUMN IF NOT EXISTS keterangan TEXT,
    ADD COLUMN IF NOT EXISTS dibatalkan_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS alasan_batal TEXT,
    ADD COLUMN IF NOT EXISTS dibatalkan_by UUID;

ALTER TABLE public.pembayaran
    ADD COLUMN IF NOT EXISTS nomor_referensi TEXT,
    ADD COLUMN IF NOT EXISTS keterangan TEXT,
    ADD COLUMN IF NOT EXISTS bukti_path TEXT,
    ADD COLUMN IF NOT EXISTS dibatalkan_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS alasan_batal TEXT,
    ADD COLUMN IF NOT EXISTS dibatalkan_by UUID,
    ADD COLUMN IF NOT EXISTS dicatat_oleh UUID;

ALTER TABLE public.detail_pembayaran
    ADD COLUMN IF NOT EXISTS dibatalkan_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS alasan_batal TEXT,
    ADD COLUMN IF NOT EXISTS dibatalkan_by UUID;

CREATE UNIQUE INDEX IF NOT EXISTS uq_utang_supplier_invoice
    ON public.utang (id_supplier, nomor_invoice)
    WHERE nomor_invoice IS NOT NULL
      AND BTRIM(nomor_invoice) <> ''
      AND dibatalkan_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_utang_jatuh_tempo
    ON public.utang (jatuh_tempo)
    WHERE dibatalkan_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_pembayaran_tanggal
    ON public.pembayaran (tanggal_pembayaran)
    WHERE dibatalkan_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_detail_pembayaran_active
    ON public.detail_pembayaran (id_utang)
    WHERE dibatalkan_at IS NULL;

INSERT INTO storage.buckets (id, name, public)
VALUES ('bukti-pembayaran', 'bukti-pembayaran', false)
ON CONFLICT (id) DO UPDATE
SET public = false;

DROP POLICY IF EXISTS "bukti_pembayaran_admin_staff_select" ON storage.objects;
DROP POLICY IF EXISTS "bukti_pembayaran_authenticated_insert" ON storage.objects;
DROP POLICY IF EXISTS "bukti_pembayaran_authenticated_update" ON storage.objects;
DROP POLICY IF EXISTS "bukti_pembayaran_admin_delete" ON storage.objects;

CREATE POLICY "bukti_pembayaran_admin_staff_select"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'bukti-pembayaran'
    AND public.current_user_role() IN ('admin', 'staff')
);

CREATE POLICY "bukti_pembayaran_authenticated_insert"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'bukti-pembayaran'
    AND public.current_user_role() IN ('admin', 'staff')
);

CREATE POLICY "bukti_pembayaran_authenticated_update"
ON storage.objects FOR UPDATE TO authenticated
USING (
    bucket_id = 'bukti-pembayaran'
    AND public.current_user_role() IN ('admin', 'staff')
)
WITH CHECK (
    bucket_id = 'bukti-pembayaran'
    AND public.current_user_role() IN ('admin', 'staff')
);

CREATE POLICY "bukti_pembayaran_admin_delete"
ON storage.objects FOR DELETE TO authenticated
USING (
    bucket_id = 'bukti-pembayaran'
    AND public.current_user_role() = 'admin'
);

CREATE OR REPLACE FUNCTION public.perbarui_utang(
    p_id_utang BIGINT,
    p_id_supplier BIGINT,
    p_tanggal_utang DATE,
    p_jatuh_tempo DATE,
    p_jumlah_utang NUMERIC,
    p_nomor_invoice TEXT DEFAULT NULL,
    p_keterangan TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_sudah_dibayar NUMERIC(15,2);
    v_status TEXT;
    v_supplier_lama BIGINT;
    v_tanggal_lama DATE;
BEGIN
    IF p_jumlah_utang IS NULL OR p_jumlah_utang <= 0 THEN
        RAISE EXCEPTION 'Jumlah utang harus lebih besar dari nol.';
    END IF;
    IF p_tanggal_utang IS NULL THEN
        RAISE EXCEPTION 'Tanggal utang wajib diisi.';
    END IF;
    IF p_jatuh_tempo IS NULL THEN
        RAISE EXCEPTION 'Tanggal jatuh tempo wajib diisi.';
    END IF;
    IF p_jatuh_tempo < p_tanggal_utang THEN
        RAISE EXCEPTION 'Tanggal jatuh tempo tidak boleh lebih awal daripada tanggal utang.';
    END IF;
    IF p_nomor_invoice IS NULL OR BTRIM(p_nomor_invoice) = '' THEN
        RAISE EXCEPTION 'Nomor invoice supplier wajib diisi.';
    END IF;

    SELECT id_supplier, tanggal_utang
    INTO v_supplier_lama, v_tanggal_lama
    FROM public.utang
    WHERE id_utang = p_id_utang
      AND dibatalkan_at IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utang tidak ditemukan atau sudah dibatalkan.';
    END IF;

    SELECT COALESCE(SUM(d.jumlah_bayar), 0)
    INTO v_sudah_dibayar
    FROM public.detail_pembayaran d
    WHERE d.id_utang = p_id_utang
      AND d.dibatalkan_at IS NULL;

    IF v_sudah_dibayar > 0 AND p_id_supplier <> v_supplier_lama THEN
        RAISE EXCEPTION 'Supplier tidak boleh diubah karena utang sudah memiliki pembayaran.';
    END IF;
    IF p_jumlah_utang < v_sudah_dibayar THEN
        RAISE EXCEPTION 'Jumlah utang tidak boleh lebih kecil daripada total pembayaran (%).', v_sudah_dibayar;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.utang u
        WHERE u.id_supplier = p_id_supplier
          AND u.id_utang <> p_id_utang
          AND u.dibatalkan_at IS NULL
          AND UPPER(BTRIM(u.nomor_invoice)) = UPPER(BTRIM(p_nomor_invoice))
    ) THEN
        RAISE EXCEPTION 'Nomor invoice sudah digunakan untuk supplier yang sama.';
    END IF;

    v_status := CASE
        WHEN v_sudah_dibayar >= p_jumlah_utang THEN 'Lunas'
        WHEN v_sudah_dibayar > 0 THEN 'Sebagian'
        ELSE 'Belum Lunas'
    END;

    UPDATE public.utang
    SET id_supplier = p_id_supplier,
        tanggal_utang = p_tanggal_utang,
        jatuh_tempo = p_jatuh_tempo,
        jumlah_utang = p_jumlah_utang,
        nomor_invoice = BTRIM(p_nomor_invoice),
        keterangan = NULLIF(BTRIM(p_keterangan), ''),
        status = v_status
    WHERE id_utang = p_id_utang;
END;
$$;

CREATE OR REPLACE FUNCTION public.catat_pembayaran(
    p_id_utang BIGINT,
    p_tanggal DATE,
    p_metode VARCHAR,
    p_jumlah NUMERIC,
    p_nomor_referensi TEXT DEFAULT NULL,
    p_keterangan TEXT DEFAULT NULL,
    p_bukti_path TEXT DEFAULT NULL
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_utang public.utang%ROWTYPE;
    v_sudah_dibayar NUMERIC(15,2);
    v_id_pembayaran BIGINT;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Sesi pengguna tidak valid.';
    END IF;
    IF p_tanggal IS NULL THEN
        RAISE EXCEPTION 'Tanggal pembayaran wajib diisi.';
    END IF;
    IF p_jumlah IS NULL OR p_jumlah <= 0 THEN
        RAISE EXCEPTION 'Nominal pembayaran harus lebih besar dari nol.';
    END IF;

    SELECT *
    INTO v_utang
    FROM public.utang
    WHERE id_utang = p_id_utang
      AND dibatalkan_at IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utang tidak ditemukan atau sudah dibatalkan.';
    END IF;
    IF p_tanggal < v_utang.tanggal_utang THEN
        RAISE EXCEPTION 'Tanggal pembayaran tidak boleh lebih awal daripada tanggal pengakuan utang.';
    END IF;

    SELECT COALESCE(SUM(d.jumlah_bayar), 0)
    INTO v_sudah_dibayar
    FROM public.detail_pembayaran d
    WHERE d.id_utang = p_id_utang
      AND d.dibatalkan_at IS NULL;

    IF v_sudah_dibayar >= v_utang.jumlah_utang THEN
        RAISE EXCEPTION 'Utang sudah lunas dan tidak dapat dibayar kembali.';
    END IF;
    IF p_jumlah > v_utang.jumlah_utang - v_sudah_dibayar THEN
        RAISE EXCEPTION 'Nominal pembayaran melebihi sisa utang sebesar %.',
            v_utang.jumlah_utang - v_sudah_dibayar;
    END IF;

    INSERT INTO public.pembayaran (
        tanggal_pembayaran, metode_pembayaran, nomor_referensi,
        keterangan, bukti_path, dicatat_oleh
    )
    VALUES (
        p_tanggal, COALESCE(NULLIF(BTRIM(p_metode), ''), 'Tunai'),
        NULLIF(BTRIM(p_nomor_referensi), ''), NULLIF(BTRIM(p_keterangan), ''),
        NULLIF(BTRIM(p_bukti_path), ''), auth.uid()
    )
    RETURNING id_pembayaran INTO v_id_pembayaran;

    INSERT INTO public.detail_pembayaran (
        id_pembayaran, id_utang, jumlah_bayar
    )
    VALUES (v_id_pembayaran, p_id_utang, p_jumlah);

    UPDATE public.utang
    SET status = CASE
        WHEN v_sudah_dibayar + p_jumlah >= v_utang.jumlah_utang THEN 'Lunas'
        ELSE 'Sebagian'
    END
    WHERE id_utang = p_id_utang;

    RETURN v_id_pembayaran;
END;
$$;

CREATE OR REPLACE FUNCTION public.batal_pembayaran(
    p_id_detail BIGINT,
    p_alasan TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_detail public.detail_pembayaran%ROWTYPE;
    v_pembayaran public.pembayaran%ROWTYPE;
    v_utang public.utang%ROWTYPE;
    v_total NUMERIC(15,2);
BEGIN
    IF public.current_user_role() <> 'admin' THEN
        RAISE EXCEPTION 'Pembatalan pembayaran hanya dapat dilakukan oleh Admin.';
    END IF;
    IF p_alasan IS NULL OR BTRIM(p_alasan) = '' THEN
        RAISE EXCEPTION 'Alasan pembatalan wajib diisi.';
    END IF;

    SELECT d.*
    INTO v_detail
    FROM public.detail_pembayaran d
    WHERE d.id_detail = p_id_detail
      AND d.dibatalkan_at IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pembayaran tidak ditemukan atau sudah dibatalkan.';
    END IF;

    UPDATE public.detail_pembayaran
    SET dibatalkan_at = NOW(),
        alasan_batal = BTRIM(p_alasan),
        dibatalkan_by = auth.uid()
    WHERE id_detail = p_id_detail;

    UPDATE public.pembayaran
    SET dibatalkan_at = NOW(),
        alasan_batal = BTRIM(p_alasan),
        dibatalkan_by = auth.uid()
    WHERE id_pembayaran = v_detail.id_pembayaran
      AND NOT EXISTS (
          SELECT 1 FROM public.detail_pembayaran d
          WHERE d.id_pembayaran = v_detail.id_pembayaran
            AND d.dibatalkan_at IS NULL
      );

    SELECT * INTO v_utang
    FROM public.utang
    WHERE id_utang = v_detail.id_utang
    FOR UPDATE;

    SELECT COALESCE(SUM(d.jumlah_bayar), 0)
    INTO v_total
    FROM public.detail_pembayaran d
    WHERE d.id_utang = v_detail.id_utang
      AND d.dibatalkan_at IS NULL;

    UPDATE public.utang
    SET status = CASE
        WHEN v_total >= v_utang.jumlah_utang THEN 'Lunas'
        WHEN v_total > 0 THEN 'Sebagian'
        ELSE 'Belum Lunas'
    END
    WHERE id_utang = v_detail.id_utang;
END;
$$;

CREATE OR REPLACE FUNCTION public.batal_utang(
    p_id_utang BIGINT,
    p_alasan TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    IF public.current_user_role() <> 'admin' THEN
        RAISE EXCEPTION 'Pembatalan utang hanya dapat dilakukan oleh Admin.';
    END IF;
    IF p_alasan IS NULL OR BTRIM(p_alasan) = '' THEN
        RAISE EXCEPTION 'Alasan pembatalan wajib diisi.';
    END IF;
    IF EXISTS (
        SELECT 1
        FROM public.detail_pembayaran d
        WHERE d.id_utang = p_id_utang
          AND d.dibatalkan_at IS NULL
    ) THEN
        RAISE EXCEPTION 'Utang masih memiliki pembayaran aktif. Batalkan pembayaran terkait terlebih dahulu.';
    END IF;

    UPDATE public.utang
    SET dibatalkan_at = NOW(),
        alasan_batal = BTRIM(p_alasan),
        dibatalkan_by = auth.uid()
    WHERE id_utang = p_id_utang
      AND dibatalkan_at IS NULL;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utang tidak ditemukan atau sudah dibatalkan.';
    END IF;
END;
$$;

-- Wrapper untuk mempertahankan kompatibilitas pemanggilan lama.
CREATE OR REPLACE FUNCTION public.perbarui_utang(
    p_id_utang BIGINT,
    p_id_supplier BIGINT,
    p_tanggal_utang DATE,
    p_jatuh_tempo DATE,
    p_jumlah_utang NUMERIC
)
RETURNS VOID
LANGUAGE SQL
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT public.perbarui_utang(
        p_id_utang, p_id_supplier, p_tanggal_utang, p_jatuh_tempo,
        p_jumlah_utang, NULL, NULL
    );
$$;

CREATE OR REPLACE FUNCTION public.catat_pembayaran(
    p_id_utang BIGINT,
    p_tanggal DATE,
    p_metode VARCHAR,
    p_jumlah NUMERIC
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    RETURN public.catat_pembayaran(
        p_id_utang, p_tanggal, p_metode, p_jumlah, NULL, NULL, NULL
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.hapus_pembayaran(p_id_detail BIGINT)
RETURNS VOID
LANGUAGE SQL
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT public.batal_pembayaran(
        p_id_detail,
        'Dibatalkan melalui fungsi hapus lama untuk kompatibilitas'
    );
$$;

-- Pembatalan wajib memakai mekanisme void; hapus permanen tidak diberikan ke role aplikasi.
DROP POLICY IF EXISTS "utang_role_delete" ON public.utang;
DROP POLICY IF EXISTS "pembayaran_role_delete" ON public.pembayaran;
DROP POLICY IF EXISTS "detail_role_delete" ON public.detail_pembayaran;
DROP POLICY IF EXISTS "supplier_role_delete" ON public.supplier;

REVOKE DELETE ON TABLE
    public.utang,
    public.pembayaran,
    public.detail_pembayaran,
    public.supplier
FROM authenticated;

REVOKE ALL ON FUNCTION public.perbarui_utang(BIGINT, BIGINT, DATE, DATE, NUMERIC, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.catat_pembayaran(BIGINT, DATE, VARCHAR, NUMERIC, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.batal_pembayaran(BIGINT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.batal_utang(BIGINT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.perbarui_utang(BIGINT, BIGINT, DATE, DATE, NUMERIC) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.catat_pembayaran(BIGINT, DATE, VARCHAR, NUMERIC) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.hapus_pembayaran(BIGINT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.perbarui_utang(BIGINT, BIGINT, DATE, DATE, NUMERIC, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.catat_pembayaran(BIGINT, DATE, VARCHAR, NUMERIC, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.batal_pembayaran(BIGINT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.batal_utang(BIGINT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.perbarui_utang(BIGINT, BIGINT, DATE, DATE, NUMERIC) TO authenticated;
GRANT EXECUTE ON FUNCTION public.catat_pembayaran(BIGINT, DATE, VARCHAR, NUMERIC) TO authenticated;
GRANT EXECUTE ON FUNCTION public.hapus_pembayaran(BIGINT) TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
