-- =========================================================
-- REFERENSI PEMBAYARAN ATOMIK DAN WAJIB UNIK
-- PT FATMA FURNITURE
-- Jalankan manual setelah migrasi-final-debugging.sql.
-- Aman dijalankan setelah migrasi-otomatisasi-referensi-pembayaran.sql.
-- Tidak mengubah nominal, tanggal, saldo, atau status transaksi.
-- =========================================================

BEGIN;

DO $$
BEGIN
    IF to_regprocedure(
        'public.catat_pembayaran(bigint,date,character varying,numeric,text,text,text)'
    ) IS NULL
       OR to_regprocedure('public.guard_payment_header()') IS NULL
       OR to_regprocedure('public.current_user_role()') IS NULL THEN
        RAISE EXCEPTION
            'Skema tidak sesuai. Jalankan migrasi-final-debugging.sql terlebih dahulu.';
    END IF;
END;
$$;

LOCK TABLE public.pembayaran IN ACCESS EXCLUSIVE MODE;

ALTER TABLE public.pembayaran
    ADD COLUMN IF NOT EXISTS nomor_referensi_otomatis BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS public.payment_reference_counters (
    tanggal_pembayaran DATE PRIMARY KEY,
    nomor_terakhir BIGINT NOT NULL CHECK (nomor_terakhir >= 0)
);

ALTER TABLE public.payment_reference_counters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.payment_reference_counters
FROM PUBLIC, anon, authenticated;

-- Sinkronkan counter dari semua referensi lama yang sudah mengikuti format.
-- Baris batal tetap dihitung agar nomor tidak pernah digunakan ulang.
INSERT INTO public.payment_reference_counters (tanggal_pembayaran, nomor_terakhir)
SELECT
    p.tanggal_pembayaran,
    MAX(SUBSTRING(p.nomor_referensi FROM 14)::BIGINT)
FROM public.pembayaran AS p
WHERE p.nomor_referensi ~ (
    '^PAY-' || pg_catalog.to_char(p.tanggal_pembayaran, 'YYYYMMDD') || '-[0-9]{4,}$'
)
GROUP BY p.tanggal_pembayaran
ON CONFLICT (tanggal_pembayaran)
DO UPDATE SET nomor_terakhir = GREATEST(
    public.payment_reference_counters.nomor_terakhir,
    EXCLUDED.nomor_terakhir
);

CREATE OR REPLACE FUNCTION public.next_payment_reference(p_tanggal DATE)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_nomor BIGINT;
    v_referensi TEXT;
BEGIN
    IF p_tanggal IS NULL THEN
        RAISE EXCEPTION 'Tanggal referensi pembayaran wajib diisi.';
    END IF;

    LOOP
        INSERT INTO public.payment_reference_counters (
            tanggal_pembayaran, nomor_terakhir
        )
        VALUES (p_tanggal, 1)
        ON CONFLICT (tanggal_pembayaran)
        DO UPDATE SET nomor_terakhir =
            public.payment_reference_counters.nomor_terakhir + 1
        RETURNING nomor_terakhir INTO v_nomor;

        v_referensi :=
            'PAY-' || pg_catalog.to_char(p_tanggal, 'YYYYMMDD') || '-' ||
            pg_catalog.lpad(v_nomor::TEXT, 4, '0');

        IF NOT EXISTS (
            SELECT 1
            FROM public.pembayaran
            WHERE pg_catalog.btrim(nomor_referensi) = v_referensi
        ) THEN
            RETURN v_referensi;
        END IF;
    END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.next_payment_reference(DATE)
FROM PUBLIC, anon, authenticated;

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
        IF NEW.nomor_referensi IS NULL OR pg_catalog.btrim(NEW.nomor_referensi) = '' THEN
            RAISE EXCEPTION 'Nomor referensi pembayaran wajib diisi.';
        END IF;
        RETURN NEW;
    END IF;

    IF current_setting('app.ledger_write', TRUE) = 'payment_reference_backfill'
       AND (NEW.tanggal_pembayaran, NEW.metode_pembayaran, NEW.keterangan,
            NEW.bukti_path, NEW.dicatat_oleh, NEW.dibatalkan_at,
            NEW.alasan_batal, NEW.dibatalkan_by)
           IS NOT DISTINCT FROM
           (OLD.tanggal_pembayaran, OLD.metode_pembayaran, OLD.keterangan,
            OLD.bukti_path, OLD.dicatat_oleh, OLD.dibatalkan_at,
            OLD.alasan_batal, OLD.dibatalkan_by)
       AND NEW.nomor_referensi IS NOT NULL
       AND pg_catalog.btrim(NEW.nomor_referensi) <> ''
       AND NEW.nomor_referensi_otomatis IS TRUE THEN
        RETURN NEW;
    END IF;

    IF current_setting('app.ledger_write', TRUE) IS DISTINCT FROM 'void_payment' THEN
        RAISE EXCEPTION 'Header pembayaran tidak dapat diubah langsung.';
    END IF;
    IF (NEW.tanggal_pembayaran, NEW.metode_pembayaran,
        NEW.nomor_referensi, NEW.nomor_referensi_otomatis,
        NEW.keterangan, NEW.bukti_path, NEW.dicatat_oleh)
       IS DISTINCT FROM
       (OLD.tanggal_pembayaran, OLD.metode_pembayaran,
        OLD.nomor_referensi, OLD.nomor_referensi_otomatis,
        OLD.keterangan, OLD.bukti_path, OLD.dicatat_oleh) THEN
        RAISE EXCEPTION 'Data asli pembayaran bersifat tetap; gunakan pembatalan untuk koreksi.';
    END IF;
    RETURN NEW;
END;
$$;

DO $$
DECLARE
    v_pembayaran RECORD;
BEGIN
    PERFORM pg_catalog.set_config(
        'app.ledger_write', 'payment_reference_backfill', TRUE
    );

    FOR v_pembayaran IN
        SELECT p.id_pembayaran, p.tanggal_pembayaran
        FROM public.pembayaran AS p
        WHERE p.nomor_referensi IS NULL
           OR pg_catalog.btrim(p.nomor_referensi) = ''
           OR p.id_pembayaran IN (
                SELECT duplikat.id_pembayaran
                FROM (
                    SELECT
                        id_pembayaran,
                        ROW_NUMBER() OVER (
                            PARTITION BY pg_catalog.btrim(nomor_referensi)
                            ORDER BY id_pembayaran
                        ) AS urutan
                    FROM public.pembayaran
                    WHERE nomor_referensi IS NOT NULL
                      AND pg_catalog.btrim(nomor_referensi) <> ''
                ) AS duplikat
                WHERE duplikat.urutan > 1
           )
        ORDER BY p.tanggal_pembayaran, p.id_pembayaran
    LOOP
        UPDATE public.pembayaran
        SET nomor_referensi =
                public.next_payment_reference(v_pembayaran.tanggal_pembayaran),
            nomor_referensi_otomatis = TRUE
        WHERE id_pembayaran = v_pembayaran.id_pembayaran;
    END LOOP;
END;
$$;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.pembayaran
        WHERE nomor_referensi IS NULL
           OR pg_catalog.btrim(nomor_referensi) = ''
    ) THEN
        RAISE EXCEPTION
            'Masih ada pembayaran tanpa nomor referensi; migration dibatalkan.';
    END IF;

    IF EXISTS (
        SELECT pg_catalog.btrim(nomor_referensi)
        FROM public.pembayaran
        GROUP BY pg_catalog.btrim(nomor_referensi)
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Masih ada nomor referensi duplikat; migration dibatalkan.';
    END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_pembayaran_nomor_referensi_normalized
    ON public.pembayaran (pg_catalog.btrim(nomor_referensi));

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_constraint
        WHERE conrelid = 'public.pembayaran'::pg_catalog.regclass
          AND conname = 'ck_pembayaran_nomor_referensi_tidak_kosong'
    ) THEN
        ALTER TABLE public.pembayaran
            ADD CONSTRAINT ck_pembayaran_nomor_referensi_tidak_kosong
            CHECK (pg_catalog.btrim(nomor_referensi) <> '') NOT VALID;
    END IF;
END;
$$;

ALTER TABLE public.pembayaran
    ALTER COLUMN nomor_referensi SET NOT NULL;

ALTER TABLE public.pembayaran
    VALIDATE CONSTRAINT ck_pembayaran_nomor_referensi_tidak_kosong;

CREATE OR REPLACE FUNCTION public.catat_pembayaran(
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
    v_nomor_referensi TEXT;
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
    FROM public.detail_pembayaran AS d
    JOIN public.pembayaran AS p ON p.id_pembayaran = d.id_pembayaran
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

    -- Parameter lama dipertahankan untuk kompatibilitas RPC; nomor dibuat DB.
    v_nomor_referensi := public.next_payment_reference(p_tanggal);

    PERFORM pg_catalog.set_config('app.ledger_write', 'payment', TRUE);
    INSERT INTO public.pembayaran (
        tanggal_pembayaran, metode_pembayaran, nomor_referensi,
        nomor_referensi_otomatis, keterangan, bukti_path, dicatat_oleh
    )
    VALUES (
        p_tanggal, COALESCE(NULLIF(BTRIM(p_metode), ''), 'Tunai'),
        v_nomor_referensi, TRUE,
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

REVOKE ALL ON FUNCTION public.catat_pembayaran(
    BIGINT, DATE, VARCHAR, NUMERIC, TEXT, TEXT, TEXT
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.catat_pembayaran(
    BIGINT, DATE, VARCHAR, NUMERIC, TEXT, TEXT, TEXT
) TO authenticated;
REVOKE ALL ON FUNCTION public.catat_pembayaran(
    BIGINT, DATE, VARCHAR, NUMERIC
) FROM PUBLIC, anon, authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
