-- =========================================================
-- OTOMATISASI NOMOR REFERENSI PEMBAYARAN
-- PT FATMA FURNITURE
-- Jalankan setelah migrasi-final-debugging.sql.
-- Mempertahankan semua referensi dan transaksi lama.
-- =========================================================

BEGIN;

DO $$
BEGIN
    IF to_regprocedure('public.next_payment_reference(date)') IS NOT NULL THEN
        RAISE EXCEPTION
            'Migration ini sudah disupersesi. Jangan jalankan ulang setelah migrasi-referensi-pembayaran-atomik.sql.';
    END IF;
END;
$$;

ALTER TABLE public.pembayaran
    ADD COLUMN IF NOT EXISTS nomor_referensi_otomatis BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS uq_pembayaran_referensi_otomatis
    ON public.pembayaran (nomor_referensi)
    WHERE nomor_referensi_otomatis IS TRUE
      AND nomor_referensi IS NOT NULL
      AND BTRIM(nomor_referensi) <> '';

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
    v_urutan BIGINT;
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

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            'payment-reference:' || pg_catalog.to_char(p_tanggal, 'YYYYMMDD'),
            0
        )
    );
    SELECT COALESCE(
        MAX(pg_catalog.substring(nomor_referensi, 14)::BIGINT),
        0
    ) + 1
    INTO v_urutan
    FROM public.pembayaran
    WHERE nomor_referensi ~ (
        '^PAY-' || pg_catalog.to_char(p_tanggal, 'YYYYMMDD') || '-[0-9]{4,}$'
    );
    v_nomor_referensi :=
        'PAY-' || pg_catalog.to_char(p_tanggal, 'YYYYMMDD') || '-' ||
        pg_catalog.lpad(v_urutan::TEXT, 4, '0');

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

NOTIFY pgrst, 'reload schema';
COMMIT;
