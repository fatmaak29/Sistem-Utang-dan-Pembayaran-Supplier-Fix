-- =========================================================
-- MIGRATION FINAL DEBUGGING
-- PT FATMA FURNITURE
-- Jalankan setelah database.sql dan migrasi-akses-pengelola.sql.
-- Migration ini menggabungkan kebutuhan kolom awal dan perbaikan final.
-- Tidak menghapus tabel atau data transaksi.
-- =========================================================

BEGIN;

ALTER TABLE public.supplier
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS status_reason TEXT;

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

CREATE INDEX IF NOT EXISTS idx_utang_jatuh_tempo
    ON public.utang (jatuh_tempo);
CREATE INDEX IF NOT EXISTS idx_detail_pembayaran_utang
    ON public.detail_pembayaran (id_utang, id_detail);
CREATE INDEX IF NOT EXISTS idx_pembayaran_tanggal
    ON public.pembayaran (tanggal_pembayaran, id_pembayaran);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.utang
        WHERE nomor_invoice IS NOT NULL
          AND BTRIM(nomor_invoice) <> ''
        GROUP BY id_supplier, UPPER(BTRIM(nomor_invoice))
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Migration dihentikan: ditemukan invoice ganda setelah normalisasi. Tinjau data duplikat sebelum menjalankan ulang.';
    END IF;
END;
$$;

DROP INDEX IF EXISTS public.uq_utang_supplier_invoice;
DROP INDEX IF EXISTS public.uq_utang_supplier_invoice_normalized;
CREATE UNIQUE INDEX uq_utang_supplier_invoice_normalized
    ON public.utang (id_supplier, UPPER(BTRIM(nomor_invoice)))
    WHERE nomor_invoice IS NOT NULL
      AND BTRIM(nomor_invoice) <> ''
;

-- The hosted Storage tables are owned by supabase_storage_admin. Configure
-- bucket bukti-pembayaran and its policies through the Supabase Dashboard;
-- see README.md. Avoid policy DDL here because SQL Editor may run as postgres.

CREATE OR REPLACE FUNCTION public.guard_supplier_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.is_active IS DISTINCT FROM TRUE THEN
            RAISE EXCEPTION 'Supplier baru harus dimulai dengan status aktif.';
        END IF;
        RETURN NEW;
    END IF;

    IF NEW.is_active IS DISTINCT FROM OLD.is_active
       OR NEW.status_reason IS DISTINCT FROM OLD.status_reason THEN
        IF current_setting('app.supplier_status_write', TRUE) IS DISTINCT FROM 'authorized' THEN
            RAISE EXCEPTION 'Status supplier hanya dapat diubah melalui prosedur Admin.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_supplier_status ON public.supplier;
CREATE TRIGGER trg_guard_supplier_status
BEFORE INSERT OR UPDATE ON public.supplier
FOR EACH ROW EXECUTE FUNCTION public.guard_supplier_status();

CREATE OR REPLACE FUNCTION public.guard_utang_write()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_total NUMERIC(15,2);
    v_auth TEXT := current_setting('app.ledger_write', TRUE);
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF auth.uid() IS NULL OR public.current_user_role() NOT IN ('admin', 'staff') THEN
            RAISE EXCEPTION 'Sesi pengguna tidak berwenang mencatat utang.';
        END IF;
        IF NEW.nomor_invoice IS NULL OR BTRIM(NEW.nomor_invoice) = '' THEN
            RAISE EXCEPTION 'Nomor invoice supplier wajib diisi untuk utang baru.';
        END IF;
        IF NEW.tanggal_utang IS NULL OR NEW.jatuh_tempo IS NULL THEN
            RAISE EXCEPTION 'Tanggal utang dan tanggal jatuh tempo wajib diisi.';
        END IF;
        IF NEW.jatuh_tempo < NEW.tanggal_utang THEN
            RAISE EXCEPTION 'Tanggal jatuh tempo tidak boleh lebih awal daripada tanggal utang.';
        END IF;
        IF NEW.jumlah_utang IS NULL OR NEW.jumlah_utang <= 0 THEN
            RAISE EXCEPTION 'Jumlah utang harus lebih besar dari nol.';
        END IF;
        IF NOT EXISTS (
            SELECT 1 FROM public.supplier s
            WHERE s.id_supplier = NEW.id_supplier AND s.is_active
        ) THEN
            RAISE EXCEPTION 'Supplier tidak ditemukan atau sudah nonaktif.';
        END IF;
        IF NEW.dibatalkan_at IS NOT NULL
           OR NEW.dibatalkan_by IS NOT NULL
           OR NEW.alasan_batal IS NOT NULL THEN
            RAISE EXCEPTION 'Utang baru tidak dapat dibuat dalam status dibatalkan.';
        END IF;
        NEW.nomor_invoice := BTRIM(NEW.nomor_invoice);
        NEW.status := 'Belum Lunas';
        RETURN NEW;
    END IF;

    IF v_auth IS NULL OR v_auth NOT IN ('edit', 'payment', 'void_utang') THEN
        RAISE EXCEPTION 'Perubahan utang hanya dapat dilakukan melalui RPC terotorisasi.';
    END IF;

    IF (NEW.id_supplier, NEW.tanggal_utang, NEW.jatuh_tempo, NEW.jumlah_utang)
       IS DISTINCT FROM
       (OLD.id_supplier, OLD.tanggal_utang, OLD.jatuh_tempo, OLD.jumlah_utang) THEN
        RAISE EXCEPTION 'Supplier, tanggal utang, jatuh tempo, dan nominal tidak dapat diubah setelah pencatatan. Batalkan transaksi dan catat koreksi baru.';
    END IF;

    IF (NEW.dibatalkan_at, NEW.dibatalkan_by, NEW.alasan_batal)
       IS DISTINCT FROM
       (OLD.dibatalkan_at, OLD.dibatalkan_by, OLD.alasan_batal)
       AND v_auth IS DISTINCT FROM 'void_utang' THEN
        RAISE EXCEPTION 'Metadata pembatalan utang hanya dapat diubah melalui RPC void Admin.';
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status
       AND (v_auth IS NULL OR v_auth NOT IN ('edit', 'payment', 'void_utang')) THEN
        RAISE EXCEPTION 'Status utang dikelola oleh sistem pembayaran.';
    END IF;

    IF (NEW.id_supplier, NEW.tanggal_utang, NEW.jatuh_tempo,
        NEW.jumlah_utang, NEW.nomor_invoice)
       IS DISTINCT FROM
       (OLD.id_supplier, OLD.tanggal_utang, OLD.jatuh_tempo,
        OLD.jumlah_utang, OLD.nomor_invoice) THEN
        IF EXISTS (
            SELECT 1 FROM public.detail_pembayaran d
            WHERE d.id_utang = OLD.id_utang
        ) THEN
            RAISE EXCEPTION 'Supplier, tanggal, jatuh tempo, invoice, dan nominal tidak dapat diubah setelah pembayaran pernah dicatat.';
        END IF;
    END IF;

    IF NEW.jumlah_utang IS NULL OR NEW.jumlah_utang <= 0
       OR NEW.tanggal_utang IS NULL THEN
        RAISE EXCEPTION 'Tanggal dan jumlah utang wajib valid.';
    END IF;
    IF NEW.jatuh_tempo IS NOT NULL AND NEW.jatuh_tempo < NEW.tanggal_utang THEN
        RAISE EXCEPTION 'Tanggal jatuh tempo tidak boleh lebih awal daripada tanggal utang.';
    END IF;
    IF (NEW.jatuh_tempo IS NULL AND OLD.jatuh_tempo IS NOT NULL)
       OR (NEW.nomor_invoice IS NULL AND OLD.nomor_invoice IS NOT NULL) THEN
        RAISE EXCEPTION 'Tanggal jatuh tempo dan nomor invoice yang sudah tercatat tidak boleh dikosongkan.';
    END IF;
    IF EXISTS (
        SELECT 1
        FROM public.detail_pembayaran d
        JOIN public.pembayaran p ON p.id_pembayaran = d.id_pembayaran
        WHERE d.id_utang = NEW.id_utang
          AND p.tanggal_pembayaran < NEW.tanggal_utang
    ) THEN
        RAISE EXCEPTION 'Tanggal utang tidak boleh melewati tanggal pembayaran yang sudah tercatat.';
    END IF;

    SELECT COALESCE(SUM(d.jumlah_bayar), 0)
    INTO v_total
    FROM public.detail_pembayaran d
    JOIN public.pembayaran p ON p.id_pembayaran = d.id_pembayaran
    WHERE d.id_utang = NEW.id_utang
      AND d.dibatalkan_at IS NULL
      AND p.dibatalkan_at IS NULL;
    IF NEW.jumlah_utang < v_total THEN
        RAISE EXCEPTION 'Jumlah utang tidak boleh lebih kecil daripada pembayaran aktif.';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_utang_write ON public.utang;
CREATE TRIGGER trg_guard_utang_write
BEFORE INSERT OR UPDATE ON public.utang
FOR EACH ROW EXECUTE FUNCTION public.guard_utang_write();

CREATE OR REPLACE FUNCTION public.guard_payment_header()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF current_setting('app.ledger_write', TRUE) IS DISTINCT FROM 'payment'
           OR auth.uid() IS NULL THEN
            RAISE EXCEPTION 'Header pembayaran hanya dapat dibuat melalui RPC pencatatan pembayaran.';
        END IF;
        IF NEW.dicatat_oleh IS DISTINCT FROM auth.uid() THEN
            RAISE EXCEPTION 'Identitas pencatat pembayaran tidak valid.';
        END IF;
        RETURN NEW;
    END IF;

    IF current_setting('app.ledger_write', TRUE) IS DISTINCT FROM 'void_payment' THEN
        RAISE EXCEPTION 'Header pembayaran tidak dapat diubah langsung.';
    END IF;
    IF (NEW.tanggal_pembayaran, NEW.metode_pembayaran,
        NEW.nomor_referensi, NEW.keterangan, NEW.bukti_path, NEW.dicatat_oleh)
       IS DISTINCT FROM
       (OLD.tanggal_pembayaran, OLD.metode_pembayaran,
        OLD.nomor_referensi, OLD.keterangan, OLD.bukti_path, OLD.dicatat_oleh) THEN
        RAISE EXCEPTION 'Data asli pembayaran bersifat tetap; gunakan pembatalan untuk koreksi.';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_payment_header ON public.pembayaran;
CREATE TRIGGER trg_guard_payment_header
BEFORE INSERT OR UPDATE ON public.pembayaran
FOR EACH ROW EXECUTE FUNCTION public.guard_payment_header();

CREATE OR REPLACE FUNCTION public.guard_payment_detail()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_utang public.utang%ROWTYPE;
    v_pembayaran public.pembayaran%ROWTYPE;
    v_total NUMERIC(15,2);
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF current_setting('app.ledger_write', TRUE) IS DISTINCT FROM 'payment' THEN
            RAISE EXCEPTION 'Detail pembayaran hanya dapat dibuat melalui RPC.';
        END IF;
    ELSIF current_setting('app.ledger_write', TRUE) IS DISTINCT FROM 'void_payment' THEN
        RAISE EXCEPTION 'Detail pembayaran tidak dapat diubah langsung.';
    ELSIF (NEW.id_pembayaran, NEW.id_utang, NEW.jumlah_bayar)
          IS DISTINCT FROM
          (OLD.id_pembayaran, OLD.id_utang, OLD.jumlah_bayar) THEN
        RAISE EXCEPTION 'Data asli pembayaran tidak dapat diubah; gunakan pembatalan.';
    END IF;

    SELECT * INTO v_utang FROM public.utang WHERE id_utang = NEW.id_utang;
    SELECT * INTO v_pembayaran
    FROM public.pembayaran
    WHERE id_pembayaran = NEW.id_pembayaran;
    IF v_utang.id_utang IS NULL OR v_pembayaran.id_pembayaran IS NULL THEN
        RAISE EXCEPTION 'Utang atau header pembayaran tidak ditemukan.';
    END IF;
    IF v_pembayaran.tanggal_pembayaran < v_utang.tanggal_utang THEN
        RAISE EXCEPTION 'Tanggal pembayaran tidak boleh lebih awal daripada tanggal utang.';
    END IF;
    IF NEW.jumlah_bayar IS NULL OR NEW.jumlah_bayar <= 0 THEN
        RAISE EXCEPTION 'Nominal pembayaran harus lebih besar dari nol.';
    END IF;
    IF TG_OP = 'INSERT' THEN
        SELECT COALESCE(SUM(d.jumlah_bayar), 0)
        INTO v_total
        FROM public.detail_pembayaran d
        JOIN public.pembayaran p ON p.id_pembayaran = d.id_pembayaran
        WHERE d.id_utang = NEW.id_utang
          AND d.dibatalkan_at IS NULL
          AND p.dibatalkan_at IS NULL;
        IF v_total + NEW.jumlah_bayar > v_utang.jumlah_utang THEN
            RAISE EXCEPTION 'Nominal pembayaran melebihi sisa utang.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_payment_detail ON public.detail_pembayaran;
CREATE TRIGGER trg_guard_payment_detail
BEFORE INSERT OR UPDATE ON public.detail_pembayaran
FOR EACH ROW EXECUTE FUNCTION public.guard_payment_detail();

DROP TRIGGER IF EXISTS trg_validasi_utang ON public.utang;
DROP TRIGGER IF EXISTS trg_validasi_detail_pembayaran ON public.detail_pembayaran;

DO $$
BEGIN
    IF to_regprocedure('public.validasi_utang_transaksi()') IS NOT NULL THEN
        EXECUTE 'REVOKE ALL ON FUNCTION public.validasi_utang_transaksi() FROM PUBLIC, anon, authenticated';
    END IF;
    IF to_regprocedure('public.validasi_detail_pembayaran()') IS NOT NULL THEN
        EXECUTE 'REVOKE ALL ON FUNCTION public.validasi_detail_pembayaran() FROM PUBLIC, anon, authenticated';
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.catat_utang(
    p_id_supplier BIGINT,
    p_tanggal_utang DATE,
    p_jatuh_tempo DATE,
    p_jumlah_utang NUMERIC,
    p_nomor_invoice TEXT,
    p_keterangan TEXT
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_id_utang BIGINT;
BEGIN
    IF auth.uid() IS NULL OR public.current_user_role() NOT IN ('admin', 'staff') THEN
        RAISE EXCEPTION 'Sesi pengguna tidak berwenang mencatat utang.';
    END IF;
    IF p_nomor_invoice IS NULL OR BTRIM(p_nomor_invoice) = '' THEN
        RAISE EXCEPTION 'Nomor invoice supplier wajib diisi.';
    END IF;
    IF p_tanggal_utang IS NULL OR p_jatuh_tempo IS NULL
       OR p_jatuh_tempo < p_tanggal_utang THEN
        RAISE EXCEPTION 'Tanggal utang dan jatuh tempo harus valid.';
    END IF;
    IF p_jumlah_utang IS NULL OR p_jumlah_utang <= 0 THEN
        RAISE EXCEPTION 'Jumlah utang harus lebih besar dari nol.';
    END IF;
    PERFORM 1
    FROM public.supplier s
    WHERE s.id_supplier = p_id_supplier
      AND s.is_active
    FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Supplier tidak ditemukan atau sudah nonaktif.';
    END IF;

    INSERT INTO public.utang (
        id_supplier, tanggal_utang, jatuh_tempo, jumlah_utang,
        nomor_invoice, keterangan, status
    )
    VALUES (
        p_id_supplier, p_tanggal_utang, p_jatuh_tempo, p_jumlah_utang,
        BTRIM(p_nomor_invoice), NULLIF(BTRIM(p_keterangan), ''), 'Belum Lunas'
    )
    RETURNING id_utang INTO v_id_utang;
    RETURN v_id_utang;
END;
$$;

-- PostgreSQL tidak dapat mengubah parameter DEFAULT melalui CREATE OR REPLACE.
-- Hapus hanya overload 7-parameter lama; overload kompatibilitas 5-parameter tetap ada.
DROP FUNCTION IF EXISTS public.perbarui_utang(
    BIGINT, BIGINT, DATE, DATE, NUMERIC, TEXT, TEXT
);

CREATE FUNCTION public.perbarui_utang(
    p_id_utang BIGINT,
    p_id_supplier BIGINT,
    p_tanggal_utang DATE,
    p_jatuh_tempo DATE,
    p_jumlah_utang NUMERIC,
    p_nomor_invoice TEXT,
    p_keterangan TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_utang public.utang%ROWTYPE;
    v_total NUMERIC(15,2);
BEGIN
    IF auth.uid() IS NULL OR public.current_user_role() NOT IN ('admin', 'staff') THEN
        RAISE EXCEPTION 'Sesi pengguna tidak berwenang mengubah utang.';
    END IF;
    SELECT * INTO v_utang
    FROM public.utang
    WHERE id_utang = p_id_utang AND dibatalkan_at IS NULL
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utang tidak ditemukan atau sudah dibatalkan.';
    END IF;
    SELECT COALESCE(SUM(d.jumlah_bayar), 0)
    INTO v_total
    FROM public.detail_pembayaran d
    JOIN public.pembayaran p ON p.id_pembayaran = d.id_pembayaran
    WHERE d.id_utang = p_id_utang
      AND d.dibatalkan_at IS NULL
      AND p.dibatalkan_at IS NULL;
    IF p_jumlah_utang IS NULL OR p_jumlah_utang <= 0
       OR p_tanggal_utang IS NULL OR p_jatuh_tempo IS NULL
       OR p_nomor_invoice IS NULL OR BTRIM(p_nomor_invoice) = '' THEN
        RAISE EXCEPTION 'Tanggal, jatuh tempo, invoice, dan jumlah utang wajib valid.';
    END IF;
    IF p_jatuh_tempo < p_tanggal_utang THEN
        RAISE EXCEPTION 'Tanggal jatuh tempo tidak boleh lebih awal daripada tanggal utang.';
    END IF;
    IF (p_id_supplier, p_tanggal_utang, p_jatuh_tempo, p_jumlah_utang)
       IS DISTINCT FROM
       (v_utang.id_supplier, v_utang.tanggal_utang, v_utang.jatuh_tempo, v_utang.jumlah_utang) THEN
        RAISE EXCEPTION 'Supplier, tanggal utang, jatuh tempo, dan nominal tidak dapat diubah setelah pencatatan. Batalkan transaksi dan catat koreksi baru.';
    END IF;
    IF p_jumlah_utang < v_total THEN
        RAISE EXCEPTION 'Jumlah utang tidak boleh lebih kecil daripada total pembayaran.';
    END IF;
    IF EXISTS (
        SELECT 1 FROM public.detail_pembayaran d
        WHERE d.id_utang = p_id_utang
          AND d.id_detail IS NOT NULL
          AND (
              p_tanggal_utang IS DISTINCT FROM v_utang.tanggal_utang
              OR p_jatuh_tempo IS DISTINCT FROM v_utang.jatuh_tempo
              OR p_jumlah_utang IS DISTINCT FROM v_utang.jumlah_utang
              OR p_id_supplier IS DISTINCT FROM v_utang.id_supplier
              OR UPPER(BTRIM(p_nomor_invoice)) IS DISTINCT FROM UPPER(BTRIM(v_utang.nomor_invoice))
          )
    ) THEN
        RAISE EXCEPTION 'Data inti utang tidak dapat diubah setelah pembayaran pernah dicatat.';
    END IF;
    IF EXISTS (
        SELECT 1
        FROM public.detail_pembayaran d
        JOIN public.pembayaran p ON p.id_pembayaran = d.id_pembayaran
        WHERE d.id_utang = p_id_utang
          AND p.tanggal_pembayaran < p_tanggal_utang
    ) THEN
        RAISE EXCEPTION 'Tanggal utang tidak boleh melewati tanggal pembayaran yang tercatat.';
    END IF;

    PERFORM set_config('app.ledger_write', 'edit', TRUE);
    UPDATE public.utang
    SET id_supplier = p_id_supplier,
        tanggal_utang = p_tanggal_utang,
        jatuh_tempo = p_jatuh_tempo,
        jumlah_utang = p_jumlah_utang,
        nomor_invoice = BTRIM(p_nomor_invoice),
        keterangan = NULLIF(BTRIM(p_keterangan), ''),
        status = CASE
            WHEN v_total >= p_jumlah_utang THEN 'Lunas'
            WHEN v_total > 0 THEN 'Sebagian'
            ELSE 'Belum Lunas'
        END
    WHERE id_utang = p_id_utang;
END;
$$;

-- Hapus overload 7-parameter lama agar definisi tanpa DEFAULT dapat dipasang.
-- Overload kompatibilitas 4-parameter tetap dipertahankan.
DROP FUNCTION IF EXISTS public.catat_pembayaran(
    BIGINT, DATE, VARCHAR, NUMERIC, TEXT, TEXT, TEXT
);

CREATE FUNCTION public.catat_pembayaran(
    p_id_utang BIGINT,
    p_tanggal DATE,
    p_metode VARCHAR,
    p_jumlah NUMERIC,
    p_nomor_referensi TEXT,
    p_keterangan TEXT,
    p_bukti_path TEXT
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_utang public.utang%ROWTYPE;
    v_dibayar NUMERIC(15,2);
    v_id_pembayaran BIGINT;
    v_file storage.objects%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL OR public.current_user_role() NOT IN ('admin', 'staff') THEN
        RAISE EXCEPTION 'Sesi pengguna tidak berwenang mencatat pembayaran.';
    END IF;
    IF p_tanggal IS NULL OR p_jumlah IS NULL OR p_jumlah <= 0 THEN
        RAISE EXCEPTION 'Tanggal pembayaran wajib diisi dan nominal harus lebih besar dari nol.';
    END IF;
    SELECT * INTO v_utang
    FROM public.utang
    WHERE id_utang = p_id_utang AND dibatalkan_at IS NULL
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utang tidak ditemukan atau sudah dibatalkan.';
    END IF;
    IF p_tanggal < v_utang.tanggal_utang THEN
        RAISE EXCEPTION 'Tanggal pembayaran tidak boleh lebih awal daripada tanggal utang.';
    END IF;
    SELECT COALESCE(SUM(d.jumlah_bayar), 0)
    INTO v_dibayar
    FROM public.detail_pembayaran d
    JOIN public.pembayaran p ON p.id_pembayaran = d.id_pembayaran
    WHERE d.id_utang = p_id_utang
      AND d.dibatalkan_at IS NULL
      AND p.dibatalkan_at IS NULL;
    IF v_dibayar >= v_utang.jumlah_utang THEN
        RAISE EXCEPTION 'Utang sudah lunas.';
    END IF;
    IF p_jumlah > v_utang.jumlah_utang - v_dibayar THEN
        RAISE EXCEPTION 'Pembayaran melebihi sisa utang sebesar %.',
            v_utang.jumlah_utang - v_dibayar;
    END IF;
    IF p_bukti_path IS NULL
       OR (storage.foldername(p_bukti_path))[1] <> auth.uid()::TEXT THEN
        RAISE EXCEPTION 'Bukti pembayaran wajib diunggah ke folder pengguna yang benar.';
    END IF;
    SELECT * INTO v_file
    FROM storage.objects
    WHERE bucket_id = 'bukti-pembayaran'
      AND name = p_bukti_path
    FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'File bukti pembayaran tidak ditemukan di bucket privat.';
    END IF;
    IF COALESCE((v_file.metadata->>'size')::BIGINT, 0) > 5242880
       OR COALESCE(v_file.metadata->>'mimetype', '') NOT IN
          ('image/jpeg', 'image/png', 'application/pdf') THEN
        RAISE EXCEPTION 'Jenis atau ukuran bukti pembayaran tidak memenuhi ketentuan.';
    END IF;

    PERFORM set_config('app.ledger_write', 'payment', TRUE);
    INSERT INTO public.pembayaran (
        tanggal_pembayaran, metode_pembayaran, nomor_referensi,
        keterangan, bukti_path, dicatat_oleh
    )
    VALUES (
        p_tanggal, COALESCE(NULLIF(BTRIM(p_metode), ''), 'Tunai'),
        NULLIF(BTRIM(p_nomor_referensi), ''),
        NULLIF(BTRIM(p_keterangan), ''),
        p_bukti_path, auth.uid()
    )
    RETURNING id_pembayaran INTO v_id_pembayaran;

    INSERT INTO public.detail_pembayaran (
        id_pembayaran, id_utang, jumlah_bayar
    )
    VALUES (v_id_pembayaran, p_id_utang, p_jumlah);

    UPDATE public.utang
    SET status = CASE
        WHEN v_dibayar + p_jumlah >= v_utang.jumlah_utang THEN 'Lunas'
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
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_id_utang BIGINT;
    v_id_pembayaran BIGINT;
    v_jumlah_utang NUMERIC(15,2);
    v_total NUMERIC(15,2);
BEGIN
    IF auth.uid() IS NULL OR public.current_user_role() <> 'admin' THEN
        RAISE EXCEPTION 'Pembatalan pembayaran hanya dapat dilakukan oleh Admin.';
    END IF;
    IF p_alasan IS NULL OR BTRIM(p_alasan) = '' THEN
        RAISE EXCEPTION 'Alasan pembatalan pembayaran wajib diisi.';
    END IF;
    SELECT id_utang INTO v_id_utang
    FROM public.detail_pembayaran
    WHERE id_detail = p_id_detail;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Detail pembayaran tidak ditemukan.';
    END IF;

    PERFORM 1 FROM public.utang
    WHERE id_utang = v_id_utang
    FOR UPDATE;
    SELECT id_pembayaran INTO v_id_pembayaran
    FROM public.detail_pembayaran
    WHERE id_detail = p_id_detail
      AND id_utang = v_id_utang
      AND dibatalkan_at IS NULL
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pembayaran sudah dibatalkan atau tidak ditemukan.';
    END IF;

    PERFORM set_config('app.ledger_write', 'void_payment', TRUE);
    UPDATE public.detail_pembayaran
    SET dibatalkan_at = NOW(),
        alasan_batal = BTRIM(p_alasan),
        dibatalkan_by = auth.uid()
    WHERE id_detail = p_id_detail;

    IF NOT EXISTS (
        SELECT 1 FROM public.detail_pembayaran
        WHERE id_pembayaran = v_id_pembayaran
          AND dibatalkan_at IS NULL
    ) THEN
        UPDATE public.pembayaran
        SET dibatalkan_at = NOW(),
            alasan_batal = BTRIM(p_alasan),
            dibatalkan_by = auth.uid()
        WHERE id_pembayaran = v_id_pembayaran;
    END IF;

    SELECT jumlah_utang INTO v_jumlah_utang
    FROM public.utang WHERE id_utang = v_id_utang;
    SELECT COALESCE(SUM(jumlah_bayar), 0) INTO v_total
    FROM public.detail_pembayaran d
    JOIN public.pembayaran p ON p.id_pembayaran = d.id_pembayaran
    WHERE d.id_utang = v_id_utang
      AND d.dibatalkan_at IS NULL
      AND p.dibatalkan_at IS NULL;

    PERFORM set_config('app.ledger_write', 'payment', TRUE);
    UPDATE public.utang
    SET status = CASE
        WHEN v_total >= v_jumlah_utang THEN 'Lunas'
        WHEN v_total > 0 THEN 'Sebagian'
        ELSE 'Belum Lunas'
    END
    WHERE id_utang = v_id_utang;
END;
$$;

CREATE OR REPLACE FUNCTION public.batal_utang(
    p_id_utang BIGINT,
    p_alasan TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL OR public.current_user_role() <> 'admin' THEN
        RAISE EXCEPTION 'Pembatalan utang hanya dapat dilakukan oleh Admin.';
    END IF;
    IF p_alasan IS NULL OR BTRIM(p_alasan) = '' THEN
        RAISE EXCEPTION 'Alasan pembatalan utang wajib diisi.';
    END IF;
    PERFORM 1 FROM public.utang
    WHERE id_utang = p_id_utang AND dibatalkan_at IS NULL
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utang tidak ditemukan atau sudah dibatalkan.';
    END IF;
    IF EXISTS (
        SELECT 1
        FROM public.detail_pembayaran d
        JOIN public.pembayaran p ON p.id_pembayaran = d.id_pembayaran
        WHERE d.id_utang = p_id_utang
          AND d.dibatalkan_at IS NULL
          AND p.dibatalkan_at IS NULL
    ) THEN
        RAISE EXCEPTION 'Batalkan seluruh pembayaran aktif terlebih dahulu.';
    END IF;

    PERFORM set_config('app.ledger_write', 'void_utang', TRUE);
    UPDATE public.utang
    SET dibatalkan_at = NOW(),
        alasan_batal = BTRIM(p_alasan),
        dibatalkan_by = auth.uid()
    WHERE id_utang = p_id_utang;
END;
$$;

CREATE OR REPLACE FUNCTION public.ubah_status_supplier(
    p_id_supplier BIGINT,
    p_aktif BOOLEAN,
    p_alasan TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL OR public.current_user_role() <> 'admin' THEN
        RAISE EXCEPTION 'Status supplier hanya dapat diubah oleh Admin.';
    END IF;
    IF p_alasan IS NULL OR BTRIM(p_alasan) = '' THEN
        RAISE EXCEPTION 'Alasan perubahan status supplier wajib diisi.';
    END IF;
    PERFORM 1 FROM public.supplier
    WHERE id_supplier = p_id_supplier
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Supplier tidak ditemukan.';
    END IF;
    PERFORM set_config('app.supplier_status_write', 'authorized', TRUE);
    UPDATE public.supplier
    SET is_active = p_aktif,
        status_reason = BTRIM(p_alasan)
    WHERE id_supplier = p_id_supplier;
END;
$$;

-- Jalur lama yang menghapus transaksi dinonaktifkan; gunakan RPC void.
REVOKE ALL ON FUNCTION public.hapus_pembayaran(BIGINT) FROM PUBLIC, anon, authenticated;

REVOKE INSERT, UPDATE, DELETE ON public.utang FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.pembayaran FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.detail_pembayaran FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.supplier FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.utang, public.pembayaran, public.detail_pembayaran, public.supplier TO authenticated;
GRANT INSERT, UPDATE ON public.supplier TO authenticated;

REVOKE ALL ON FUNCTION public.catat_utang(BIGINT, DATE, DATE, NUMERIC, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.perbarui_utang(BIGINT, BIGINT, DATE, DATE, NUMERIC, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.catat_pembayaran(BIGINT, DATE, VARCHAR, NUMERIC, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.batal_pembayaran(BIGINT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.batal_utang(BIGINT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.ubah_status_supplier(BIGINT, BOOLEAN, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.guard_supplier_status() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_utang_write() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_payment_header() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_payment_detail() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.catat_utang(BIGINT, DATE, DATE, NUMERIC, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.perbarui_utang(BIGINT, BIGINT, DATE, DATE, NUMERIC, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.catat_pembayaran(BIGINT, DATE, VARCHAR, NUMERIC, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.batal_pembayaran(BIGINT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.batal_utang(BIGINT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ubah_status_supplier(BIGINT, BOOLEAN, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.perbarui_utang(BIGINT, BIGINT, DATE, DATE, NUMERIC) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.catat_pembayaran(BIGINT, DATE, VARCHAR, NUMERIC) FROM PUBLIC, anon, authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
