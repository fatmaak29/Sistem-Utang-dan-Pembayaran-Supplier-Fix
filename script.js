// ==========================================================
// SISTEM UTANG & PEMBAYARAN SUPPLIER
// PT FATMA FURNITURE
// frontend/js/script.js
// ==========================================================


// ==========================================================
// VARIABLE GLOBAL
// ==========================================================

let editSupplierId = null;
let editUtangId = null;

let dataSupplier = [];
let dataUtang = [];
let dataPembayaran = [];
let aplikasiDiinisialisasi = false;
let dataLaporan = [];
let totalBayarLaporan = {};
let dataLaporanPembayaran = [];
let currentUserRole = null;
let validasiSesiPromise = null;
let validasiSesiUserId = null;
let sedangPemulihanPassword = false;
const UKURAN_HALAMAN_DATA = 1000;
const ROLE_VALID = ["admin", "staff", "viewer"];
const DATA_SIMULASI_PENGUNJUNG = {
    supplier: [
        {
            id_supplier: 90001,
            nama_supplier: "CV Kayu Contoh (Simulasi)",
            alamat: "Alamat contoh",
            no_telp: "-",
            is_active: true
        },
        {
            id_supplier: 90002,
            nama_supplier: "UD Logam Demo (Simulasi)",
            alamat: "Alamat contoh",
            no_telp: "-",
            is_active: true
        },
        {
            id_supplier: 90003,
            nama_supplier: "PT Kemasan Fiktif (Simulasi)",
            alamat: "Alamat contoh",
            no_telp: "-",
            is_active: true
        }
    ],
    utang: [
        {
            id_utang: 91001,
            id_supplier: 90001,
            tanggal_utang: "2026-09-10",
            jatuh_tempo: "2026-10-10",
            jumlah_utang: 12500000,
            status: "Sebagian",
            nomor_invoice: "SIM-INV-001",
            keterangan: "Pembelian bahan baku - data simulasi",
            dibatalkan_at: null,
            supplier: { nama_supplier: "CV Kayu Contoh (Simulasi)" }
        },
        {
            id_utang: 91002,
            id_supplier: 90002,
            tanggal_utang: "2026-11-18",
            jatuh_tempo: "2026-12-18",
            jumlah_utang: 8300000,
            status: "Belum Lunas",
            nomor_invoice: "SIM-INV-002",
            keterangan: "Pembelian perlengkapan - data simulasi",
            dibatalkan_at: null,
            supplier: { nama_supplier: "UD Logam Demo (Simulasi)" }
        },
        {
            id_utang: 91003,
            id_supplier: 90003,
            tanggal_utang: "2026-07-01",
            jatuh_tempo: "2026-08-01",
            jumlah_utang: 3200000,
            status: "Lunas",
            nomor_invoice: "SIM-INV-003",
            keterangan: "Pembelian kemasan - data simulasi",
            dibatalkan_at: null,
            supplier: { nama_supplier: "PT Kemasan Fiktif (Simulasi)" }
        },
        {
            id_utang: 91004,
            id_supplier: 90001,
            tanggal_utang: "2026-10-25",
            jatuh_tempo: "2026-11-25",
            jumlah_utang: 5000000,
            status: "Sebagian",
            nomor_invoice: "SIM-INV-004",
            keterangan: "Pembelian bahan baku - data simulasi",
            dibatalkan_at: null,
            supplier: { nama_supplier: "CV Kayu Contoh (Simulasi)" }
        }
    ],
    pembayaran: [
        {
            id_detail: 92001,
            id_utang: 91001,
            jumlah_bayar: 4000000,
            dibatalkan_at: null,
            pembayaran: {
                id_pembayaran: 93001,
                tanggal_pembayaran: "2026-09-25",
                metode_pembayaran: "Transfer Bank",
                nomor_referensi: "SIM-PAY-001",
                keterangan: "Pembayaran simulasi",
                bukti_path: null,
                dibatalkan_at: null
            },
            utang: {
                id_utang: 91001,
                id_supplier: 90001,
                nomor_invoice: "SIM-INV-001",
                keterangan: "Pembelian bahan baku - data simulasi",
                tanggal_utang: "2026-09-10",
                dibatalkan_at: null,
                supplier: { nama_supplier: "CV Kayu Contoh (Simulasi)" }
            }
        },
        {
            id_detail: 92002,
            id_utang: 91001,
            jumlah_bayar: 3500000,
            dibatalkan_at: null,
            pembayaran: {
                id_pembayaran: 93002,
                tanggal_pembayaran: "2026-10-02",
                metode_pembayaran: "Tunai",
                nomor_referensi: "SIM-PAY-002",
                keterangan: "Pembayaran simulasi",
                bukti_path: null,
                dibatalkan_at: null
            },
            utang: {
                id_utang: 91001,
                id_supplier: 90001,
                nomor_invoice: "SIM-INV-001",
                keterangan: "Pembelian bahan baku - data simulasi",
                tanggal_utang: "2026-09-10",
                dibatalkan_at: null,
                supplier: { nama_supplier: "CV Kayu Contoh (Simulasi)" }
            }
        },
        {
            id_detail: 92003,
            id_utang: 91003,
            jumlah_bayar: 3200000,
            dibatalkan_at: null,
            pembayaran: {
                id_pembayaran: 93003,
                tanggal_pembayaran: "2026-07-20",
                metode_pembayaran: "Transfer Bank",
                nomor_referensi: "SIM-PAY-003",
                keterangan: "Pelunasan simulasi",
                bukti_path: null,
                dibatalkan_at: null
            },
            utang: {
                id_utang: 91003,
                id_supplier: 90003,
                nomor_invoice: "SIM-INV-003",
                keterangan: "Pembelian kemasan - data simulasi",
                tanggal_utang: "2026-07-01",
                dibatalkan_at: null,
                supplier: { nama_supplier: "PT Kemasan Fiktif (Simulasi)" }
            }
        },
        {
            id_detail: 92004,
            id_utang: 91004,
            jumlah_bayar: 1100000,
            dibatalkan_at: null,
            pembayaran: {
                id_pembayaran: 93004,
                tanggal_pembayaran: "2026-11-02",
                metode_pembayaran: "QRIS",
                nomor_referensi: "SIM-PAY-004",
                keterangan: "Pembayaran simulasi",
                bukti_path: null,
                dibatalkan_at: null
            },
            utang: {
                id_utang: 91004,
                id_supplier: 90001,
                nomor_invoice: "SIM-INV-004",
                keterangan: "Pembelian bahan baku - data simulasi",
                tanggal_utang: "2026-10-25",
                dibatalkan_at: null,
                supplier: { nama_supplier: "CV Kayu Contoh (Simulasi)" }
            }
        }
    ]
};

function roleDapatMengelolaData() {
    return currentUserRole === "admin" || currentUserRole === "staff";
}

function pastikanBolehMengelolaData() {
    if (roleDapatMengelolaData()) {
        return true;
    }

    alert("Akun ini hanya dapat melihat data simulasi.");
    return false;
}

function salinDataSimulasiPengunjung() {
    return JSON.parse(JSON.stringify(DATA_SIMULASI_PENGUNJUNG));
}

async function ambilSemuaHalaman(buatQuery) {
    const hasil = [];
    for (let mulai = 0; ; mulai += UKURAN_HALAMAN_DATA) {
        const { data, error } = await buatQuery()
            .range(mulai, mulai + UKURAN_HALAMAN_DATA - 1);
        if (error) {
            return { data: null, error };
        }
        const halaman = data || [];
        hasil.push(...halaman);
        if (halaman.length < UKURAN_HALAMAN_DATA) {
            return { data: hasil, error: null };
        }
    }
}

function tanggalHariIniJakarta() {
    const bagian = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());
    const nilai = {};
    bagian.forEach(function (item) { nilai[item.type] = item.value; });
    return `${nilai.year}-${nilai.month}-${nilai.day}`;
}

function tanggalEfektifJakarta(timestamp) {
    if (!timestamp) return null;
    const tanggal = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date(timestamp));
    const nilai = {};
    tanggal.forEach(function (item) { nilai[item.type] = item.value; });
    return `${nilai.year}-${nilai.month}-${nilai.day}`;
}

function selisihHariTanggal(tanggalAkhir, tanggalAwal) {
    const akhir = tanggalAkhir.split("-").map(Number);
    const awal = tanggalAwal.split("-").map(Number);
    return Math.round((
        Date.UTC(akhir[0], akhir[1] - 1, akhir[2]) -
        Date.UTC(awal[0], awal[1] - 1, awal[2])
    ) / 86400000);
}


// ==========================================================
// FORMAT RUPIAH
// ==========================================================

function formatRupiah(angka) {

    return "Rp" + new Intl.NumberFormat("id-ID", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(Number(angka || 0));

}


// ==========================================================
// FORMAT TANGGAL
// ==========================================================

function formatTanggal(tanggal) {

    if (!tanggal) {
        return "-";
    }

    const bagian = tanggal.split("-");

    if (bagian.length !== 3) {
        return tanggal;
    }

    return `${bagian[2]}/${bagian[1]}/${bagian[0]}`;

}


// ==========================================================
// ESCAPE HTML
// ==========================================================

function escapeHtml(value) {

    if (value === null || value === undefined) {
        return "";
    }

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}


// ==========================================================
// SAAT HALAMAN SELESAI DIMUAT
// ==========================================================

document.addEventListener("DOMContentLoaded", async function () {

    console.log("SCRIPT.JS BERHASIL DIMUAT");

    try {
        localStorage.removeItem("fatma-furniture-login-email");
    } catch (error) {
        console.warn("Email login lama tidak dapat dihapus dari penyimpanan browser:", error);
    }

    setupAutentikasi();
    sedangPemulihanPassword =
        new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    if (sedangPemulihanPassword) {
        tampilkanFormAutentikasi("reset");
    }

    if (!window.db) {

        console.error("DATABASE BELUM TERHUBUNG");
        document.body.classList.remove("auth-checking");

        tampilkanPesanLogin(
            "Database belum terhubung. Periksa backend/config.js."
        );

        return;
    }

    window.db.auth.onAuthStateChange(function (event, session) {

        if (event === "SIGNED_OUT") {
            sedangPemulihanPassword = false;
            currentUserRole = null;
            validasiSesiPromise = null;
            validasiSesiUserId = null;
            perbaruiTampilanAutentikasi(null);
            tampilkanFormAutentikasi("login");
            document.body.classList.remove("auth-checking");
            return;
        }

        if (event === "PASSWORD_RECOVERY") {
            sedangPemulihanPassword = true;
            perbaruiTampilanAutentikasi(null);
            tampilkanFormAutentikasi("reset");
            return;
        }

        if (session) {
            window.setTimeout(function () {
                validasiDanBukaAplikasi(session);
            }, 0);
        }

    });

    const { data, error } = await window.db.auth.getSession();

    if (error) {
        console.error("Gagal memeriksa sesi login:", error);
        document.body.classList.remove("auth-checking");
        tampilkanPesanLogin(
            "Sesi login tidak dapat diperiksa. Muat ulang halaman dan coba lagi."
        );
        return;
    }

    if (data.session && !sedangPemulihanPassword) {
        await validasiDanBukaAplikasi(data.session);
    } else if (!data.session) {
        perbaruiTampilanAutentikasi(null);
        document.body.classList.remove("auth-checking");
    } else {
        document.body.classList.remove("auth-checking");
    }

});


// ==========================================================
// AUTENTIKASI SUPABASE
// ==========================================================

function setupAutentikasi() {

    const formLogin = document.getElementById("formLogin");
    const formRegister = document.getElementById("formRegister");
    const formResetPassword = document.getElementById("formResetPassword");
    const tombolKeluar = document.getElementById("logoutButton");
    const tombolLupaPassword = document.getElementById("forgotPasswordButton");
    const tombolDaftar = document.getElementById("showRegisterButton");
    const tombolKembaliLogin = document.getElementById("showLoginButton");

    formLogin.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (!window.db) {
            tampilkanPesanLogin("Database belum terhubung.");
            return;
        }

        const tombolMasuk = document.getElementById("loginButton");
        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;

        tombolMasuk.disabled = true;
        tampilkanPesanLogin("");

        try {
            const { error } = await window.db.auth.signInWithPassword({
                email,
                password
            });

            if (error) {
                console.error("Login gagal:", error);

                if (error.code === "email_not_confirmed") {
                    tampilkanPesanLogin(
                        "Email akun belum dikonfirmasi. Konfirmasikan akun di Supabase Authentication → Users, lalu coba login lagi."
                    );
                } else if (error.code === "invalid_credentials") {
                    tampilkanPesanLogin(
                        "Email atau password salah. Periksa kembali lalu coba lagi."
                    );
                } else {
                    tampilkanPesanLogin(
                        "Login gagal: " + error.message
                    );
                }

                return;
            }

        } catch (error) {
            console.error("Tidak dapat menghubungi layanan login:", error);
            tampilkanPesanLogin(
                "Layanan login tidak dapat dihubungi. Periksa koneksi internet dan konfigurasi Supabase."
            );
        } finally {
            tombolMasuk.disabled = false;
        }

    });

    tombolDaftar.addEventListener("click", function () {
        formRegister.reset();
        tampilkanFormAutentikasi("register");
    });

    tombolKembaliLogin.addEventListener("click", function () {
        formRegister.reset();
        tampilkanFormAutentikasi("login");
    });

    formRegister.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (!window.db) {
            tampilkanPesanRegister("Database belum terhubung.");
            return;
        }

        const nama = document.getElementById("registerFullName").value.trim();
        const email = document.getElementById("registerEmail").value.trim();
        const password = document.getElementById("registerPassword").value;
        const konfirmasi = document.getElementById("registerPasswordConfirm").value;
        const tombol = document.getElementById("registerButton");

        if (!nama) {
            tampilkanPesanRegister("Nama lengkap wajib diisi.");
            return;
        }
        if (password.length < 8) {
            tampilkanPesanRegister("Password harus terdiri dari minimal 8 karakter.");
            return;
        }
        if (password !== konfirmasi) {
            tampilkanPesanRegister("Konfirmasi password tidak sama.");
            return;
        }

        tombol.disabled = true;
        tampilkanPesanRegister("");
        try {
            const { data, error } = await window.db.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: nama
                    }
                }
            });

            if (error) {
                console.error("Registrasi gagal:", error);
                tampilkanPesanRegister("Registrasi gagal: " + error.message);
                return;
            }

            if (!data.session) {
                tampilkanPesanRegister(
                    "Akun dibuat, tetapi Supabase belum mengaktifkan login langsung. " +
                    "Nonaktifkan konfirmasi email pada pengaturan Authentication Supabase."
                );
                return;
            }

            formRegister.reset();
            tampilkanPesanRegister("Akun berhasil dibuat. Membuka aplikasi...");
        } catch (error) {
            console.error("Tidak dapat menghubungi layanan registrasi:", error);
            tampilkanPesanRegister(
                "Registrasi tidak dapat diproses. Periksa koneksi internet dan konfigurasi Supabase."
            );
        } finally {
            tombol.disabled = false;
        }
    });

    tombolLupaPassword.addEventListener("click", async function () {
        const email = document.getElementById("loginEmail").value.trim();
        if (!email) {
            tampilkanPesanLogin("Masukkan email akun terlebih dahulu.");
            document.getElementById("loginEmail").focus();
            return;
        }

        tombolLupaPassword.disabled = true;
        tampilkanPesanLogin("");
        try {
            const { error } = await window.db.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.href.split("#")[0]
            });
            if (error) {
                console.error("Permintaan reset password gagal:", error);
                tampilkanPesanLogin(
                    "Email reset password gagal dikirim. Periksa konfigurasi URL redirect Supabase dan coba lagi."
                );
                return;
            }

            tampilkanPesanLogin(
                "Jika email terdaftar, tautan reset password akan dikirim. Periksa kotak masuk dan folder spam."
            );
        } catch (error) {
            console.error("Tidak dapat mengirim email reset password:", error);
            tampilkanPesanLogin("Email reset password tidak dapat dikirim. Periksa koneksi internet.");
        } finally {
            tombolLupaPassword.disabled = false;
        }
    });

    formResetPassword.addEventListener("submit", async function (event) {
        event.preventDefault();
        const password = document.getElementById("newPassword").value;
        const konfirmasi = document.getElementById("confirmNewPassword").value;
        const pesan = document.getElementById("resetPasswordMessage");
        const tombol = document.getElementById("resetPasswordButton");

        if (password.length < 8) {
            pesan.textContent = "Password harus terdiri dari minimal 8 karakter.";
            return;
        }
        if (password !== konfirmasi) {
            pesan.textContent = "Konfirmasi password tidak sama.";
            return;
        }

        tombol.disabled = true;
        pesan.textContent = "";
        try {
            const { error } = await window.db.auth.updateUser({ password });
            if (error) {
                console.error("Gagal memperbarui password:", error);
                pesan.textContent =
                    "Password gagal diperbarui. Buka kembali tautan reset terbaru dari email.";
                return;
            }

            formResetPassword.reset();
            await window.db.auth.signOut({ scope: "local" });
            tampilkanFormAutentikasi("login");
            tampilkanPesanLogin("Password berhasil diperbarui. Silakan masuk dengan password baru.");
        } catch (error) {
            console.error("Tidak dapat memperbarui password:", error);
            pesan.textContent = "Password tidak dapat diperbarui. Periksa koneksi internet dan coba lagi.";
        } finally {
            tombol.disabled = false;
        }
    });

    tombolKeluar.addEventListener("click", async function () {

        const { error } = await window.db.auth.signOut();

        if (error) {
            console.error("Gagal keluar:", error);
            alert("Gagal keluar dari aplikasi.\n\n" + error.message);
        }

    });

}


function tampilkanPesanLogin(pesan) {

    const elemen = document.getElementById("loginMessage");

    if (elemen) {
        elemen.textContent = pesan;
    }
}

function tampilkanPesanRegister(pesan) {
    const elemen = document.getElementById("registerMessage");
    if (elemen) {
        elemen.textContent = pesan;
    }
}

function pesanGagalSimpanData(judul, error) {
    const pesan = error?.message || "";
    if (/column .* does not exist|could not find the .* column|schema cache/i.test(pesan)) {
        return (
            judul +
            "\n\nKolom penyempurnaan database belum tersedia. Jalankan " +
            "database/migrasi-penyempurnaan-sia.sql melalui Supabase SQL Editor, " +
            "lalu muat ulang aplikasi. Data lama tidak akan dihapus."
        );
    }
    if (/row-level security policy/i.test(error.message || "")) {
        return (
            judul +
            "\n\nHak akses database Supabase belum sesuai. Jalankan file " +
            "database/migrasi-akses-pengelola.sql di SQL Editor Supabase, " +
            "lalu coba lagi. Data yang sudah ada tidak dihapus."
        );
    }

    return judul + "\n\n" + error.message;
}


function tampilkanFormAutentikasi(mode) {
    const formLogin = document.getElementById("formLogin");
    const formRegister = document.getElementById("formRegister");
    const formReset = document.getElementById("formResetPassword");
    const judul = document.getElementById("authTitle");
    const deskripsi = document.querySelector(".auth-description");
    const isReset = mode === "reset";
    const isRegister = mode === "register";

    formLogin.hidden = isReset || isRegister;
    formRegister.hidden = !isRegister;
    formReset.hidden = !isReset;
    judul.textContent = isReset
        ? "Buat Password Baru"
        : isRegister
            ? "Daftar Akun"
            : "Masuk ke Aplikasi";
    deskripsi.innerHTML = isReset
        ? "Masukkan password baru untuk akun Anda."
        : isRegister
            ? "Buat akun Pengunjung untuk melihat data simulasi."
            : "Sistem Utang &amp; Pembayaran Supplier<br>PT Fatma Furniture";
    document.getElementById("resetPasswordMessage").textContent = "";
    tampilkanPesanRegister("");
}


function perbaruiTampilanAutentikasi(session) {

    document.body.classList.toggle(
        "authenticated",
        Boolean(session && currentUserRole)
    );

    const elemenEmail = document.getElementById("userEmail");
    perbaruiTampilanBerdasarkanRole();

    if (elemenEmail) {
        elemenEmail.textContent =
            session && session.user ? session.user.email : "Pengguna";
    }

    if (!session) {
        dataSupplier = [];
        dataUtang = [];
        dataPembayaran = [];
        dataLaporan = [];
        dataLaporanPembayaran = [];
        totalBayarLaporan = {};
        window.__laporanAgingExcel = null;
        window.__laporanKartuExcel = null;
        currentUserRole = null;
        perbaruiTampilanBerdasarkanRole();
    } else {
        tampilkanPesanLogin("");
    }

}

function perbaruiTampilanBerdasarkanRole() {
    const label = {
        admin: "Admin",
        staff: "Pengelola",
        viewer: "Pengunjung"
    }[currentUserRole] || "Akun belum memiliki role";
    const roleLabel = document.getElementById("userRoleLabel");
    if (roleLabel) {
        roleLabel.textContent = label;
    }

    document.querySelectorAll(".admin-only").forEach(function (element) {
        element.hidden = currentUserRole !== "admin";
    });

    const viewerBanner = document.getElementById("viewerModeBanner");
    if (viewerBanner) {
        viewerBanner.hidden = currentUserRole !== "viewer";
    }

    const tombolEksporLaporan = document.getElementById("exportLaporan");
    if (tombolEksporLaporan) {
        tombolEksporLaporan.hidden = !roleDapatMengelolaData();
    }

    [
        "formSupplier",
        "formUtang",
        "formPembayaran"
    ].forEach(function (id) {
        const form = document.getElementById(id);
        const card = form?.closest(".card");
        if (card) {
            card.hidden = !roleDapatMengelolaData();
        }
    });
}

async function validasiDanBukaAplikasi(session) {

    if (!session || !session.user || sedangPemulihanPassword) {
        document.body.classList.remove("auth-checking");
        return;
    }

    if (
        validasiSesiPromise &&
        validasiSesiUserId === session.user.id
    ) {
        return validasiSesiPromise;
    }

    validasiSesiUserId = session.user.id;
    validasiSesiPromise = (async function () {
        const { data, error } = await window.db
            .from("user_roles")
            .select("role")
            .eq("user_id", session.user.id)
            .maybeSingle();

        if (error || !data || !ROLE_VALID.includes(data.role)) {
            console.error(
                "Role akun tidak dapat diverifikasi:",
                error || "Baris role tidak ditemukan atau nilainya tidak dikenal."
            );
            currentUserRole = null;
            validasiSesiPromise = null;
            validasiSesiUserId = null;
            perbaruiTampilanAutentikasi(null);
            document.body.classList.remove("auth-checking");
            tampilkanFormAutentikasi("login");
            tampilkanPesanLogin(
                error
                    ? "Role akun gagal dimuat. Akses aplikasi diblokir; coba lagi setelah koneksi pulih."
                    : "Role akun tidak ditemukan. Minta Admin memeriksa tabel user_roles."
            );

            const { error: signOutError } =
                await window.db.auth.signOut({ scope: "local" });
            if (signOutError) {
                console.error("Sesi dengan role tidak valid gagal ditutup:", signOutError);
            }
            return;
        }

        currentUserRole = data.role;
        perbaruiTampilanBerdasarkanRole();
        perbaruiTampilanAutentikasi(session);
        await inisialisasiAplikasi();
        document.body.classList.remove("auth-checking");
    })().catch(function (error) {
        console.error("Aplikasi gagal dibuka setelah validasi role:", error);
        currentUserRole = null;
        validasiSesiPromise = null;
        validasiSesiUserId = null;
        perbaruiTampilanAutentikasi(null);
        document.body.classList.remove("auth-checking");
        tampilkanPesanLogin(
            "Aplikasi gagal dimuat dengan aman. Periksa koneksi dan coba masuk kembali."
        );
    });

    return validasiSesiPromise;
}


async function inisialisasiAplikasi() {

    if (!aplikasiDiinisialisasi) {
        setupNavigasi();
        setupSidebar();
        setupFormSupplier();
        setupFormUtang();
        setupFormPembayaran();
        setupPencarianSupplier();
        setupLaporan();
        setupAudit();
        aplikasiDiinisialisasi = true;
    }

    await refreshSemuaData();

}


// ==========================================================
// NAVIGASI SIDEBAR
// ==========================================================

function setupNavigasi() {

    const menuItems =
        document.querySelectorAll(".menu-item");

    const pages =
        document.querySelectorAll(".page");


    menuItems.forEach(function (menu) {

        menu.addEventListener("click", async function () {

            const target = this.dataset.page;

            console.log("Menu diklik:", target);

            if (target === "audit" && currentUserRole !== "admin") {
                return;
            }


            // Hapus active menu
            menuItems.forEach(function (item) {
                item.classList.remove("active");
            });


            // Hapus active page
            pages.forEach(function (page) {
                page.classList.remove("active");
            });


            // Aktifkan menu
            this.classList.add("active");


            // Cari halaman
            const targetPage =
                document.getElementById(
                    "page-" + target
                );


            if (targetPage) {

                targetPage.classList.add("active");

            } else {

                console.error(
                    "Halaman tidak ditemukan:",
                    "page-" + target
                );

                return;
            }


            // Refresh data sesuai halaman
            if (!window.db) {
                return;
            }


            if (target === "dashboard") {

                await loadDashboard();

            }


            if (target === "supplier") {

                await loadSupplier();

            }


            if (target === "utang") {

                await loadSupplier();
                await loadUtang();

            }


            if (target === "pembayaran") {

                await loadSupplier();
                await loadUtang();
                await loadPembayaran();

            }

            if (target === "laporan") {

                await loadSupplier();
                await loadLaporan();

            }

            if (target === "audit" && currentUserRole === "admin") {
                await loadAudit();
            }

        });

    });

}


// ==========================================================
// SIDEBAR
// ==========================================================

function setupSidebar() {

    const tombol =
        document.getElementById("toggleSidebar");


    if (!tombol) {
        return;
    }


    tombol.addEventListener("click", function () {

        if (window.innerWidth <= 800) {

            document.body.classList.toggle(
                "sidebar-mobile"
            );

        } else {

            document.body.classList.toggle(
                "sidebar-hidden"
            );

        }

    });

}


// ==========================================================
// REFRESH SEMUA DATA
// ==========================================================

async function refreshSemuaData() {

    await loadSupplier();

    await loadUtang();

    await loadPembayaran();

    await loadDashboard();

}


// ==========================================================
// ==========================================================
// SUPPLIER
// ==========================================================
// ==========================================================


// ==========================================================
// SETUP FORM SUPPLIER
// ==========================================================

function setupFormSupplier() {

    const form =
        document.getElementById("formSupplier");


    if (!form) {
        return;
    }


    form.addEventListener(
        "submit",
        simpanSupplier
    );


    form.addEventListener(
        "reset",
        function () {

            editSupplierId = null;

            const judul =
                document.getElementById(
                    "judulSupplier"
                );

            const tombol =
                document.getElementById(
                    "btnSupplier"
                );


            if (judul) {
                judul.textContent =
                    "Tambah Supplier";
            }


            if (tombol) {

                tombol.innerHTML =
                    '<i class="fa-solid fa-floppy-disk"></i> Simpan Supplier';

            }

        }
    );

}


// ==========================================================
// LOAD SUPPLIER
// ==========================================================

async function loadSupplier() {

    if (currentUserRole === "viewer") {
        dataSupplier = salinDataSimulasiPengunjung().supplier;
        tampilkanSupplier(dataSupplier);
        isiDropdownSupplier();
        return;
    }

    if (!window.db) {
        return;
    }


    const { data, error } = await ambilSemuaHalaman(function () {
        return window.db
            .from("supplier")
            .select("*")
            .order("id_supplier", { ascending: true });
    });


    if (error) {

        console.error(
            "Gagal mengambil supplier:",
            error
        );

        return;
    }


    dataSupplier = data || [];


    tampilkanSupplier(dataSupplier);

    isiDropdownSupplier();

}


// ==========================================================
// TAMPILKAN SUPPLIER
// ==========================================================

function tampilkanSupplier(data) {

    const tbody =
        document.getElementById(
            "tabelSupplier"
        );


    const jumlah =
        document.getElementById(
            "jumlahSupplier"
        );


    if (jumlah) {

        jumlah.textContent =
            `${data.length} supplier`;

    }


    if (!tbody) {
        return;
    }


    if (data.length === 0) {

        tbody.innerHTML = `

            <tr>

                <td
                    colspan="5"
                    class="empty"
                >

                    Belum ada data supplier.

                </td>

            </tr>

        `;

        return;
    }


    tbody.innerHTML =
        data.map(function (supplier, index) {
            const tombolHapus = currentUserRole === "admin"
                ? `
                    <button
                        type="button"
                        class="icon-btn ${supplier.is_active === false ? "edit" : "delete"}"
                        onclick="ubahStatusSupplier(${supplier.id_supplier}, ${supplier.is_active === false})"
                        title="${supplier.is_active === false ? "Aktifkan Supplier" : "Nonaktifkan Supplier"}"
                    >
                        <i class="fa-solid ${supplier.is_active === false ? "fa-toggle-on" : "fa-toggle-off"}"></i>
                    </button>
                `
                : "";
            const tombolEdit = roleDapatMengelolaData()
                ? `
                    <button
                        type="button"
                        class="icon-btn edit"
                        onclick="editSupplier(${supplier.id_supplier})"
                        title="Edit Supplier"
                    >
                        <i class="fa-solid fa-pen"></i>
                    </button>
                `
                : "";

            return `

                <tr>

                    <td>
                        ${index + 1}
                    </td>

                    <td>
                        ${escapeHtml(
                            supplier.nama_supplier
                        )}
                    </td>

                    <td>
                        ${escapeHtml(
                            supplier.alamat || "-"
                        )}
                    </td>

                    <td>
                        ${escapeHtml(
                            supplier.no_telp || "-"
                        )}
                    </td>
                    <td><span class="status ${supplier.is_active === false ? "belum" : "lunas"}">${supplier.is_active === false ? "Nonaktif" : "Aktif"}</span></td>

                    <td class="actions">
                        ${tombolEdit}
                        ${tombolHapus}
                    </td>

                </tr>

            `;

        }).join("");

}


// ==========================================================
// SIMPAN / UPDATE SUPPLIER
// ==========================================================

async function simpanSupplier(event) {

    event.preventDefault();

    if (!pastikanBolehMengelolaData()) {
        return;
    }

    if (!window.db) {

        alert("Database belum terhubung.");

        return;
    }


    const nama =
        document
            .getElementById("namaSupplier")
            .value
            .trim();


    const alamat =
        document
            .getElementById("alamat")
            .value
            .trim();


    const noTelp =
        document
            .getElementById("noTelp")
            .value
            .trim();


    if (!nama) {

        alert("Nama supplier wajib diisi.");

        return;
    }


    const payload = {

        nama_supplier: nama,

        alamat:
            alamat === ""
                ? null
                : alamat,

        no_telp:
            noTelp === ""
                ? null
                : noTelp

    };


    let error;


    if (editSupplierId === null) {

        const hasil =
            await window.db
                .from("supplier")
                .insert([payload]);

        error = hasil.error;

    } else {

        const hasil =
            await window.db
                .from("supplier")
                .update(payload)
                .eq(
                    "id_supplier",
                    editSupplierId
                );

        error = hasil.error;

    }


    if (error) {

        console.error(
            "Gagal menyimpan supplier:",
            error
        );

        alert(pesanGagalSimpanData("Supplier gagal disimpan.", error));

        return;
    }


    alert(
        editSupplierId === null
            ? "Supplier berhasil ditambahkan."
            : "Supplier berhasil diperbarui."
    );


    editSupplierId = null;


    document
        .getElementById("formSupplier")
        .reset();


    await refreshSemuaData();

}


// ==========================================================
// EDIT SUPPLIER
// ==========================================================

function editSupplier(id) {

    if (!roleDapatMengelolaData()) {
        return;
    }

    const supplier =
        dataSupplier.find(function (item) {

            return Number(item.id_supplier) ===
                Number(id);

        });


    if (!supplier) {

        alert("Data supplier tidak ditemukan.");

        return;
    }


    editSupplierId =
        supplier.id_supplier;


    document.getElementById(
        "namaSupplier"
    ).value =
        supplier.nama_supplier || "";


    document.getElementById(
        "alamat"
    ).value =
        supplier.alamat || "";


    document.getElementById(
        "noTelp"
    ).value =
        supplier.no_telp || "";


    document.getElementById(
        "judulSupplier"
    ).textContent =
        "Edit Supplier";


    document.getElementById(
        "btnSupplier"
    ).innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Update Supplier';


    document.getElementById(
        "formSupplier"
    ).scrollIntoView({
        behavior: "smooth"
    });

}


// ==========================================================
// HAPUS SUPPLIER
// ==========================================================

async function ubahStatusSupplier(id, aktif) {

    if (!window.db || currentUserRole !== "admin") {
        return;
    }

    const alasan = prompt(
        aktif ? "Masukkan alasan mengaktifkan kembali supplier:" :
            "Masukkan alasan menonaktifkan supplier:"
    );
    if (!alasan || !alasan.trim()) {
        return;
    }

    const { error } = await window.db.rpc("ubah_status_supplier", {
        p_id_supplier: id,
        p_aktif: aktif,
        p_alasan: alasan.trim()
    });

    if (error) {
        console.error("Gagal mengubah status supplier:", error);
        alert("Status supplier gagal diperbarui.\n\n" + error.message);
        return;
    }

    alert(aktif ? "Supplier berhasil diaktifkan." : "Supplier berhasil dinonaktifkan.");
    await refreshSemuaData();
}


// ==========================================================
// PENCARIAN SUPPLIER
// ==========================================================

function setupPencarianSupplier() {

    const input =
        document.getElementById(
            "cariSupplier"
        );


    if (!input) {
        return;
    }


    input.addEventListener(
        "input",
        function () {

            const keyword =
                this.value
                    .toLowerCase()
                    .trim();


            const hasil =
                dataSupplier.filter(
                    function (supplier) {

                        return (

                            String(
                                supplier.nama_supplier || ""
                            )
                                .toLowerCase()
                                .includes(keyword)

                            ||

                            String(
                                supplier.alamat || ""
                            )
                                .toLowerCase()
                                .includes(keyword)

                            ||

                            String(
                                supplier.no_telp || ""
                            )
                                .toLowerCase()
                                .includes(keyword)

                        );

                    }
                );


            tampilkanSupplier(hasil);

        }
    );

}


// ==========================================================
// DROPDOWN SUPPLIER UNTUK UTANG
// ==========================================================

function isiDropdownSupplier() {

    const select =
        document.getElementById(
            "supplierUtang"
        );


    if (!select) {
        return;
    }


    const nilaiSaatIni =
        select.value;


    select.innerHTML =
        '<option value="">Pilih Supplier</option>';


    dataSupplier.forEach(
        function (supplier) {
            if (supplier.is_active === false) return;

            const option =
                document.createElement(
                    "option"
                );


            option.value =
                supplier.id_supplier;


            option.textContent =
                supplier.nama_supplier;


            select.appendChild(option);

        }
    );


    select.value =
        nilaiSaatIni;

}


// ==========================================================
// ==========================================================
// UTANG
// ==========================================================
// ==========================================================


// ==========================================================
// SETUP FORM UTANG
// ==========================================================

function setupFormUtang() {

    const form =
        document.getElementById(
            "formUtang"
        );


    if (!form) {
        return;
    }


    form.addEventListener(
        "submit",
        simpanUtang
    );


    form.addEventListener(
        "reset",
        function () {

            editUtangId = null;


            const judul =
                document.getElementById(
                    "judulUtang"
                );


            const tombol =
                document.getElementById(
                    "btnUtang"
                );


            if (judul) {

                judul.textContent =
                    "Tambah Utang";

            }


            if (tombol) {

                tombol.innerHTML =
                    '<i class="fa-solid fa-floppy-disk"></i> Simpan Utang';

            }
            const supplier = document.getElementById("supplierUtang");
            if (supplier) {
                supplier.disabled = false;
            }

        }
    );

}


// ==========================================================
// LOAD UTANG
// ==========================================================

async function loadUtang() {

    if (currentUserRole === "viewer") {
        dataUtang = salinDataSimulasiPengunjung().utang;
        await tampilkanUtang();
        await isiDropdownUtang();
        return;
    }

    if (!window.db) {
        return;
    }


    const hasil = await ambilSemuaHalaman(function () {
        return window.db
            .from("utang")
            .select(`
                id_utang,
                id_supplier,
                tanggal_utang,
                jatuh_tempo,
                jumlah_utang,
                status,
                nomor_invoice,
                keterangan,
                dibatalkan_at,
                supplier (
                    nama_supplier
                )
            `)
            .is("dibatalkan_at", null)
            .order("id_utang", { ascending: true });
    });

    const { data, error } = hasil;

    if (error) {

        console.error(
            "Gagal mengambil utang:",
            error
        );

        return;
    }


    dataUtang = data || [];


    await tampilkanUtang();

    await isiDropdownUtang();

}


// ==========================================================
// TOTAL PEMBAYARAN PER UTANG
// ==========================================================

async function ambilTotalPembayaranUtang() {

    if (currentUserRole === "viewer") {
        const totals = {};
        DATA_SIMULASI_PENGUNJUNG.pembayaran.forEach(function (detail) {
            if (detail.dibatalkan_at || detail.pembayaran?.dibatalkan_at) {
                return;
            }
            totals[detail.id_utang] =
                (totals[detail.id_utang] || 0) +
                Number(detail.jumlah_bayar || 0);
        });
        return totals;
    }

    const { data, error } = await ambilSemuaHalaman(function () {
        return window.db
            .from("detail_pembayaran")
            .select("id_utang, jumlah_bayar, dibatalkan_at, pembayaran(dibatalkan_at)")
            .order("id_detail", { ascending: true });
    });


    if (error) {

        console.error(
            "Gagal mengambil detail pembayaran:",
            error
        );

        return null;

    }


    const totals = {};


    (data || []).forEach(
        function (detail) {
            if (detail.dibatalkan_at || detail.pembayaran?.dibatalkan_at) return;

            const id =
                detail.id_utang;


            if (!totals[id]) {
                totals[id] = 0;
            }


            totals[id] +=
                Number(
                    detail.jumlah_bayar || 0
                );

        }
    );


    return totals;

}


// ==========================================================
// TAMPILKAN UTANG
// ==========================================================

async function tampilkanUtang() {

    const tbody =
        document.getElementById(
            "tabelUtang"
        );


    if (!tbody) {
        return;
    }


    if (dataUtang.length === 0) {

        tbody.innerHTML = `

            <tr>

                <td
                    colspan="11"
                    class="empty"
                >

                    Belum ada data utang.

                </td>

            </tr>

        `;

        return;
    }


    const totalBayar =
        await ambilTotalPembayaranUtang();
    if (!totalBayar) {
        tbody.innerHTML = '<tr><td colspan="11" class="empty">Saldo pembayaran gagal dimuat. Muat ulang data sebelum melanjutkan.</td></tr>';
        return;
    }


    tbody.innerHTML =
        dataUtang.map(
            function (utang, index) {
                const tombolHapus = currentUserRole === "admin"
                    ? `
                        <button
                            type="button"
                            class="icon-btn delete"
                            onclick="hapusUtang(${utang.id_utang})"
                            title="Batalkan Utang"
                        >
                            <i class="fa-solid fa-ban"></i>
                        </button>
                    `
                    : "";
                const tombolEdit = roleDapatMengelolaData()
                    ? `
                        <button
                            type="button"
                            class="icon-btn edit"
                            onclick="editUtang(${utang.id_utang})"
                            title="Edit Utang"
                        >
                            <i class="fa-solid fa-pen"></i>
                        </button>
                    `
                    : "";

                const jumlahUtang =
                    Number(
                        utang.jumlah_utang || 0
                    );


                const terbayar =
                    Number(
                        totalBayar[
                            utang.id_utang
                        ] || 0
                    );


                const sisa =
                    Math.max(
                        jumlahUtang - terbayar,
                        0
                    );


                let statusClass =
                    "belum";


                if (
                    utang.status ===
                    "Sebagian"
                ) {

                    statusClass =
                        "sebagian";

                }


                if (
                    utang.status ===
                    "Lunas"
                ) {

                    statusClass =
                        "lunas";

                }


                return `

                    <tr>

                        <td>
                            ${index + 1}
                        </td>

                        <td>
                            ${escapeHtml(
                                utang.supplier
                                    ?.nama_supplier
                                || "-"
                            )}
                        </td>
                        <td>${escapeHtml(utang.nomor_invoice || "-")}</td>
                        <td>${escapeHtml(utang.keterangan || "-")}</td>

                        <td>
                            ${formatTanggal(
                                utang.tanggal_utang
                            )}
                        </td>

                        <td>
                            ${formatTanggal(
                                utang.jatuh_tempo
                            )}
                        </td>

                        <td>
                            ${formatRupiah(
                                jumlahUtang
                            )}
                        </td>

                        <td>
                            ${formatRupiah(
                                terbayar
                            )}
                        </td>

                        <td>
                            ${formatRupiah(
                                sisa
                            )}
                        </td>

                        <td>

                            <span
                                class="status ${statusClass}"
                            >

                                ${escapeHtml(
                                    utang.status
                                )}

                            </span>

                        </td>

                        <td class="actions">
                            ${tombolEdit}
                            ${tombolHapus}
                        </td>

                    </tr>

                `;

            }
        ).join("");

}


// ==========================================================
// SIMPAN UTANG
// ==========================================================

async function simpanUtang(event) {

    event.preventDefault();

    if (!pastikanBolehMengelolaData()) {
        return;
    }

    if (!window.db) {

        alert("Database belum terhubung.");

        return;
    }


    const idSupplier =
        document.getElementById(
            "supplierUtang"
        ).value;


    const tanggalUtang =
        document.getElementById(
            "tanggalUtang"
        ).value;


    const jatuhTempo =
        document.getElementById(
            "jatuhTempo"
        ).value;


    const jumlahUtang =
        Number(
            document.getElementById(
                "jumlahUtang"
            ).value
        );

    const nomorInvoice =
        document.getElementById("nomorInvoiceUtang").value.trim();
    const keterangan =
        document.getElementById("keteranganUtang").value.trim();


    if (!idSupplier) {

        alert("Pilih supplier terlebih dahulu.");

        return;
    }


    if (!tanggalUtang) {

        alert("Tanggal utang wajib diisi.");

        return;
    }

    if (!jatuhTempo) {
        alert("Tanggal jatuh tempo wajib diisi.");
        return;
    }

    if (jatuhTempo < tanggalUtang) {
        alert("Tanggal jatuh tempo tidak boleh lebih awal daripada tanggal utang.");
        return;
    }

    if (!nomorInvoice) {
        alert("Nomor invoice supplier wajib diisi.");
        return;
    }

    const invoiceDuplikat = dataUtang.some(function (item) {
        return item.dibatalkan_at == null &&
            Number(item.id_supplier) === Number(idSupplier) &&
            String(item.nomor_invoice || "").trim().toUpperCase() === nomorInvoice.toUpperCase() &&
            (editUtangId === null || Number(item.id_utang) !== Number(editUtangId));
    });
    if (invoiceDuplikat) {
        alert("Nomor invoice sudah digunakan untuk supplier yang sama.");
        return;
    }


    if (
        !jumlahUtang ||
        jumlahUtang <= 0
    ) {

        alert(
            "Jumlah utang harus lebih dari 0."
        );

        return;
    }


    const payload = {

        id_supplier:
            Number(idSupplier),

        tanggal_utang:
            tanggalUtang,

        jatuh_tempo:
            jatuhTempo || null,

        jumlah_utang:
            jumlahUtang,
        nomor_invoice: nomorInvoice,
        keterangan: keterangan

    };

    if (editUtangId !== null) {
        const utangLama = dataUtang.find(function (item) {
            return Number(item.id_utang) === Number(editUtangId);
        });
        if (utangLama && (
            Number(utangLama.id_supplier) !== payload.id_supplier ||
            utangLama.tanggal_utang !== payload.tanggal_utang ||
            (utangLama.jatuh_tempo || null) !== payload.jatuh_tempo ||
            Number(utangLama.jumlah_utang) !== payload.jumlah_utang
        )) {
            alert(
                "Supplier, tanggal utang, jatuh tempo, dan nominal tidak dapat diubah setelah dicatat agar laporan historis tetap akurat. Minta Admin membatalkan transaksi, lalu catat koreksi baru."
            );
            return;
        }
    }


    let error;


    if (editUtangId === null) {
        const hasil = await window.db.rpc("catat_utang", {
            p_id_supplier: payload.id_supplier,
            p_tanggal_utang: payload.tanggal_utang,
            p_jatuh_tempo: payload.jatuh_tempo,
            p_jumlah_utang: payload.jumlah_utang,
            p_nomor_invoice: payload.nomor_invoice,
            p_keterangan: payload.keterangan
        });
        error = hasil.error;

    } else {

        const hasil = await window.db.rpc("perbarui_utang", {
            p_id_utang: editUtangId,
            p_id_supplier: payload.id_supplier,
            p_tanggal_utang: payload.tanggal_utang,
            p_jatuh_tempo: payload.jatuh_tempo,
            p_jumlah_utang: payload.jumlah_utang,
            p_nomor_invoice: payload.nomor_invoice,
            p_keterangan: payload.keterangan
        });

        error = hasil.error;

    }


    if (error) {

        console.error(
            "Gagal menyimpan utang:",
            error
        );


        alert(pesanGagalSimpanData("Data utang gagal disimpan.", error));

        return;
    }


    alert(
        editUtangId === null
            ? "Utang berhasil ditambahkan."
            : "Utang berhasil diperbarui."
    );


    editUtangId = null;


    document
        .getElementById("formUtang")
        .reset();


    await refreshSemuaData();

}


// ==========================================================
// EDIT UTANG
// ==========================================================

function editUtang(id) {

    if (!roleDapatMengelolaData()) {
        return;
    }

    const utang =
        dataUtang.find(
            function (item) {

                return Number(
                    item.id_utang
                ) === Number(id);

            }
        );


    if (!utang) {

        alert(
            "Data utang tidak ditemukan."
        );

        return;
    }


    editUtangId =
        utang.id_utang;


    const selectSupplier = document.getElementById("supplierUtang");
    const supplierUtang = dataSupplier.find(function (item) {
        return Number(item.id_supplier) === Number(utang.id_supplier);
    });
    if (supplierUtang && !Array.from(selectSupplier.options).some(function (option) {
        return Number(option.value) === Number(supplierUtang.id_supplier);
    })) {
        selectSupplier.add(new Option(
            `${supplierUtang.nama_supplier} (nonaktif - utang lama)`,
            supplierUtang.id_supplier
        ));
    }
    selectSupplier.value = utang.id_supplier;


    document.getElementById(
        "tanggalUtang"
    ).value =
        utang.tanggal_utang || "";


    document.getElementById(
        "jatuhTempo"
    ).value =
        utang.jatuh_tempo || "";


    document.getElementById(
        "jumlahUtang"
    ).value =
        utang.jumlah_utang || "";

    document.getElementById("nomorInvoiceUtang").value =
        utang.nomor_invoice || "";
    document.getElementById("keteranganUtang").value =
        utang.keterangan || "";

    ambilTotalPembayaranUtang().then(function (totalBayar) {
        if (!totalBayar) {
            alert("Saldo pembayaran gagal dimuat. Muat ulang sebelum mengedit utang.");
            return;
        }
        const sudahBayar = Number(totalBayar[utang.id_utang] || 0);
        document.getElementById("supplierUtang").disabled = sudahBayar > 0;
    });


    document.getElementById(
        "judulUtang"
    ).textContent =
        "Edit Utang";


    document.getElementById(
        "btnUtang"
    ).innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Update Utang';


    document.getElementById(
        "formUtang"
    ).scrollIntoView({
        behavior: "smooth"
    });

}


// ==========================================================
// HAPUS UTANG
// ==========================================================

async function hapusUtang(id) {

    if (!window.db || currentUserRole !== "admin") {
        return;
    }


    const alasan = prompt("Masukkan alasan pembatalan utang:");
    if (!alasan || !alasan.trim()) {
        return;
    }
    const { error } = await window.db.rpc("batal_utang", {
        p_id_utang: id,
        p_alasan: alasan.trim()
    });


    if (error) {

        console.error(
            "Gagal menghapus utang:",
            error
        );


        alert(
            "Utang gagal dibatalkan.\n\n" +
            "Jika utang sudah mempunyai pembayaran, hapus pembayaran terlebih dahulu."
        );

        return;
    }


    alert(
        "Data utang berhasil dibatalkan."
    );


    await refreshSemuaData();

}


// ==========================================================
// ==========================================================
// PEMBAYARAN
// ==========================================================
// ==========================================================


// ==========================================================
// SETUP FORM PEMBAYARAN
// ==========================================================

function setupFormPembayaran() {

    const form =
        document.getElementById(
            "formPembayaran"
        );


    if (!form) {
        return;
    }


    form.addEventListener(
        "submit",
        simpanPembayaran
    );

    document.getElementById("utangPembayaran").addEventListener(
        "change",
        tampilkanDetailUtangPembayaran
    );
    form.addEventListener("reset", function () {
        const detail = document.getElementById("detailUtangPembayaran");
        detail.textContent = "";
        detail.hidden = true;
        document.getElementById("nomorReferensiPembayaran").value = "";
    });

}


// ==========================================================
// DROPDOWN UTANG
// HANYA UTANG YANG BELUM LUNAS
// ==========================================================

async function isiDropdownUtang() {

    const select =
        document.getElementById(
            "utangPembayaran"
        );


    if (!select) {
        return;
    }

    if (currentUserRole === "viewer") {
        select.replaceChildren(new Option("Data simulasi hanya untuk dilihat", ""));
        select.disabled = true;
        return;
    }

    const totalBayar =
        await ambilTotalPembayaranUtang();

    if (!totalBayar) {
        select.innerHTML = '<option value="">Saldo utang gagal dimuat</option>';
        select.disabled = true;
        return;
    }
    select.disabled = false;

    select.innerHTML =
        '<option value="">Pilih Utang Supplier</option>';


    dataUtang.forEach(
        function (utang) {

            const jumlah =
                Number(
                    utang.jumlah_utang || 0
                );


            const dibayar =
                Number(
                    totalBayar[
                        utang.id_utang
                    ] || 0
                );


            const sisa =
                jumlah - dibayar;


            if (utang.dibatalkan_at || sisa <= 0) {
                return;
            }


            const option =
                document.createElement(
                    "option"
                );


            option.value =
                utang.id_utang;


            const identitasInvoice = utang.nomor_invoice?.trim()
                ? `Invoice ${utang.nomor_invoice.trim()}`
                : `ID Utang ${utang.id_utang}`;
            option.textContent =
                `${utang.supplier?.nama_supplier || "Supplier"} - ${identitasInvoice} - Sisa ${formatRupiah(sisa)}`;


            option.dataset.sisa =
                sisa;


            select.appendChild(
                option
            );

        }
    );

}

async function tampilkanDetailUtangPembayaran() {
    if (!roleDapatMengelolaData()) {
        return;
    }

    const select = document.getElementById("utangPembayaran");
    const detail = document.getElementById("detailUtangPembayaran");
    const idUtang = Number(select.value);
    if (!idUtang) {
        detail.textContent = "";
        detail.hidden = true;
        return;
    }

    const utang = dataUtang.find(function (item) {
        return Number(item.id_utang) === idUtang;
    });
    if (!utang) {
        detail.textContent = "Detail utang tidak ditemukan. Muat ulang data sebelum mencatat pembayaran.";
        detail.hidden = false;
        return;
    }

    const totalBayar = await ambilTotalPembayaranUtang();
    if (!totalBayar) {
        detail.textContent = "Sisa utang gagal dimuat. Muat ulang data sebelum mencatat pembayaran.";
        detail.hidden = false;
        return;
    }
    if (Number(select.value) !== idUtang) return;

    const sudahDibayar = Number(totalBayar[idUtang] || 0);
    const sisa = Math.max(Number(utang.jumlah_utang || 0) - sudahDibayar, 0);
    const invoice = utang.nomor_invoice?.trim()
        ? `Invoice ${utang.nomor_invoice.trim()}`
        : `ID Utang ${utang.id_utang}`;
    const option = select.selectedOptions[0];
    if (option) {
        option.dataset.sisa = String(sisa);
        option.textContent =
            `${utang.supplier?.nama_supplier || "Supplier"} - ${invoice} - Sisa ${formatRupiah(sisa)}`;
    }

    const jumlahBayar = document.getElementById("jumlahBayar");
    jumlahBayar.max = String(sisa);
    if (Number(jumlahBayar.value) > sisa) jumlahBayar.value = "";

    detail.textContent =
        `${utang.supplier?.nama_supplier || "Supplier"} · ${invoice} · ` +
        `Tanggal utang ${formatTanggal(utang.tanggal_utang)} · ` +
        `Jatuh tempo ${formatTanggal(utang.jatuh_tempo)} · ` +
        `Utang awal ${formatRupiah(utang.jumlah_utang)} · ` +
        `Sudah dibayar ${formatRupiah(sudahDibayar)} · Sisa ${formatRupiah(sisa)}`;
    detail.hidden = false;
}


// ==========================================================
// SIMPAN PEMBAYARAN
// ==========================================================

async function simpanPembayaran(event) {

    event.preventDefault();
    if (!pastikanBolehMengelolaData()) {
        return;
    }
    const tombol = document.querySelector("#formPembayaran button[type='submit']");


    if (!window.db) {

        alert(
            "Database belum terhubung."
        );

        return;
    }
    if (tombol?.disabled) return;
    if (tombol) tombol.disabled = true;


    const idUtang =
        Number(
            document.getElementById(
                "utangPembayaran"
            ).value
        );


    const tanggal =
        document.getElementById(
            "tanggalPembayaran"
        ).value;


    const jumlah =
        Number(
            document.getElementById(
                "jumlahBayar"
            ).value
        );


    const metode =
        document.getElementById(
            "metodePembayaran"
        ).value;

    const keterangan =
        document.getElementById("keteranganPembayaran").value.trim();
    const file =
        document.getElementById("buktiPembayaran").files[0] || null;


    if (!idUtang) {
        alert(
            "Pilih utang supplier."
        );
        if (tombol) tombol.disabled = false;
        return;
    }


    if (!tanggal) {
        alert(
            "Tanggal pembayaran wajib diisi."
        );
        if (tombol) tombol.disabled = false;
        return;
    }


    if (
        !jumlah ||
        jumlah <= 0
    ) {
        alert(
            "Jumlah pembayaran harus lebih dari 0."
        );
        if (tombol) tombol.disabled = false;
        return;
    }

    const utangDipilih = dataUtang.find(function (item) {
        return Number(item.id_utang) === idUtang;
    });
    if (!utangDipilih) {
        alert("Utang supplier tidak ditemukan.");
        if (tombol) tombol.disabled = false;
        return;
    }
    if (tanggal < utangDipilih.tanggal_utang) {
        alert("Tanggal pembayaran tidak boleh lebih awal daripada tanggal pengakuan utang.");
        if (tombol) tombol.disabled = false;
        return;
    }
    const totalBayar = await ambilTotalPembayaranUtang();
    if (!totalBayar) {
        alert("Sisa utang gagal dimuat. Muat ulang data sebelum mencatat pembayaran.");
        if (tombol) tombol.disabled = false;
        return;
    }
    const sisaUtang = Math.max(
        Number(utangDipilih.jumlah_utang || 0) -
        Number(totalBayar[idUtang] || 0),
        0
    );
    if (jumlah > sisaUtang) {
        alert(`Jumlah pembayaran melebihi sisa utang ${formatRupiah(sisaUtang)}.`);
        if (tombol) tombol.disabled = false;
        return;
    }

    if (!file) {
        alert("Bukti pembayaran wajib diunggah.");
        if (tombol) tombol.disabled = false;
        return;
    }
    const ekstensi = file.name.split(".").pop().toLowerCase();
    if (!["jpg", "jpeg", "png", "pdf"].includes(ekstensi)) {
        alert("Bukti pembayaran harus berupa JPG, JPEG, PNG, atau PDF.");
        if (tombol) tombol.disabled = false;
        return;
    }
    if (file.size > 5 * 1024 * 1024) {
        alert("Ukuran bukti pembayaran maksimal 5 MB.");
        if (tombol) tombol.disabled = false;
        return;
    }

    let buktiPath = null;
    const { data: userData, error: userError } = await window.db.auth.getUser();
    if (userError || !userData?.user?.id) {
        console.error("Tidak dapat memverifikasi pengguna sebelum unggah bukti:", userError);
        alert("Sesi pengguna tidak valid. Silakan masuk kembali.");
        if (tombol) tombol.disabled = false;
        return;
    }
    buktiPath = `${userData.user.id}/${idUtang}_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9_.-]/g, "_")}`;
    const { error: uploadError } = await window.db.storage
        .from("bukti-pembayaran")
        .upload(buktiPath, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type
        });
    if (uploadError) {
        console.error("Bukti pembayaran gagal diunggah:", uploadError);
        alert("Bukti pembayaran gagal diunggah.\n\n" + uploadError.message);
        if (tombol) tombol.disabled = false;
        return;
    }

    let error;
    let idPembayaranTersimpan = null;
    try {
        const hasil = await window.db.rpc("catat_pembayaran", {
            p_id_utang: idUtang,
            p_tanggal: tanggal,
            p_metode: metode,
            p_jumlah: jumlah,
            p_nomor_referensi: null,
            p_keterangan: keterangan || null,
            p_bukti_path: buktiPath
        });
        error = hasil.error;
        idPembayaranTersimpan = hasil.data;
    } catch (requestError) {
        console.error("Permintaan pencatatan pembayaran gagal:", requestError);
        const { error: cleanupError } = await window.db.storage
            .from("bukti-pembayaran").remove([buktiPath]);
        if (cleanupError) {
            console.error("File bukti yatim tidak dapat dibersihkan:", cleanupError);
        }
        alert("Pembayaran gagal dicatat. Bukti yang terunggah telah dibersihkan jika memungkinkan.");
        if (tombol) tombol.disabled = false;
        return;
    }


    if (error) {

        console.error("Gagal menyimpan pembayaran:", error);
        const { error: cleanupError } = await window.db.storage
            .from("bukti-pembayaran").remove([buktiPath]);
        if (cleanupError) {
            console.error("File bukti yatim tidak dapat dibersihkan:", cleanupError);
        }

        alert(pesanGagalSimpanData("Pembayaran gagal disimpan.", error));
        if (tombol) tombol.disabled = false;
        return;

    }


    document
        .getElementById(
            "formPembayaran"
        )
        .reset();
    if (tombol) tombol.disabled = false;


    await refreshSemuaData();
    const pembayaranTersimpan = dataPembayaran.find(function (detail) {
        return Number(detail.pembayaran?.id_pembayaran) ===
            Number(idPembayaranTersimpan);
    });
    const nomorReferensiTersimpan =
        pembayaranTersimpan?.pembayaran?.nomor_referensi?.trim();
    if (!nomorReferensiTersimpan) {
        console.error(
            "Pembayaran tersimpan tetapi nomor referensi tidak dapat diverifikasi:",
            idPembayaranTersimpan
        );
        alert(
            "Pembayaran tersimpan, tetapi nomor referensi tidak dapat diverifikasi. " +
            "Jangan catat ulang pembayaran ini. Muat ulang data atau hubungi Admin."
        );
        return;
    }

    alert(
        `Pembayaran berhasil disimpan.\nNomor referensi: ${nomorReferensiTersimpan}`
    );

}


// ==========================================================
// LOAD PEMBAYARAN
// ==========================================================

async function loadPembayaran() {

    if (currentUserRole === "viewer") {
        dataPembayaran = salinDataSimulasiPengunjung().pembayaran;
        tampilkanPembayaran();
        return;
    }

    if (!window.db) {
        return;
    }


    const { data, error } = await ambilSemuaHalaman(function () {
        return window.db
            .from("detail_pembayaran")
            .select(`
                id_detail,
                id_utang,
                jumlah_bayar,
                dibatalkan_at,
                alasan_batal,
                pembayaran (
                    id_pembayaran,
                    tanggal_pembayaran,
                    metode_pembayaran,
                    nomor_referensi,
                    keterangan,
                    bukti_path,
                    dibatalkan_at,
                    alasan_batal
                ),

                utang (
                    id_utang,
                    id_supplier,
                    nomor_invoice,
                    keterangan,
                    supplier (
                        nama_supplier
                    )
                )
            `)
            .order("id_detail", { ascending: false });
    });


    if (error) {

        console.error(
            "Gagal mengambil pembayaran:",
            error
        );

        return;
    }


    dataPembayaran =
        data || [];


    tampilkanPembayaran();

}


// ==========================================================
// TAMPILKAN PEMBAYARAN
// ==========================================================

function tampilkanPembayaran() {

    const tbody =
        document.getElementById(
            "tabelPembayaran"
        );


    if (!tbody) {
        return;
    }


    if (
        dataPembayaran.length === 0
    ) {

        tbody.innerHTML = `

            <tr>

                <td
                    colspan="10"
                    class="empty"
                >

                    Belum ada pembayaran.

                </td>

            </tr>

        `;

        return;
    }


    tbody.innerHTML =
        dataPembayaran.map(
            function (detail, index) {
                const pembayaran = detail.pembayaran || {};
                const tombolHapus = currentUserRole === "admin" &&
                    !detail.dibatalkan_at && !pembayaran.dibatalkan_at
                    ? `
                        <button
                            type="button"
                            class="icon-btn delete"
                            onclick="batalPembayaran(${detail.id_detail})"
                            title="Batalkan Pembayaran"
                        >
                            <i class="fa-solid fa-ban"></i>
                        </button>
                    `
                    : "";
                const bukti = roleDapatMengelolaData() && pembayaran.bukti_path
                    ? `<button type="button" class="btn secondary" data-bukti-path="${escapeHtml(pembayaran.bukti_path)}">Lihat bukti</button>`
                    : "-";
                const batal = detail.dibatalkan_at || pembayaran.dibatalkan_at;

                return `

                    <tr>

                        <td>
                            ${index + 1}
                        </td>

                        <td>
                            ${escapeHtml(
                                detail
                                    .utang
                                    ?.supplier
                                    ?.nama_supplier
                                || "-"
                            )}
                        </td>

                        <td>
                            ${formatTanggal(
                                detail
                                    .pembayaran
                                    ?.tanggal_pembayaran
                            )}
                        </td>

                        <td>
                            ${escapeHtml(pembayaran.nomor_referensi || "-")}
                        </td>
                        <td>${escapeHtml(pembayaran.keterangan || "-")}</td>
                        <td>${formatRupiah(detail.jumlah_bayar)}</td>
                        <td>
                            ${escapeHtml(pembayaran.metode_pembayaran || "-")}
                        </td>
                        <td>${bukti}</td>
                        <td>${batal ? "Dibatalkan" : "Aktif"}</td>
                        <td class="actions">

                            ${tombolHapus}

                        </td>

                    </tr>

                `;

            }
        ).join("");

    tbody.querySelectorAll("[data-bukti-path]").forEach(function (button) {
        button.addEventListener("click", function () {
            lihatBuktiPembayaran(button.dataset.buktiPath);
        });
    });

}

async function lihatBuktiPembayaran(path) {
    if (!roleDapatMengelolaData()) {
        return;
    }

    const tab = window.open("about:blank", "_blank");
    if (!tab) {
        alert("Izinkan pop-up browser untuk membuka bukti pembayaran.");
        return;
    }
    const { data, error } = await window.db.storage
        .from("bukti-pembayaran")
        .createSignedUrl(path, 60);
    if (error) {
        tab.close();
        console.error("Gagal membuat tautan bukti pembayaran:", error);
        alert("Bukti pembayaran tidak dapat dibuka.\n\n" + error.message);
        return;
    }
    tab.opener = null;
    tab.location = data.signedUrl;
}


// ==========================================================
// HAPUS PEMBAYARAN
// ==========================================================

async function batalPembayaran(idDetail) {

    if (!window.db || currentUserRole !== "admin") {
        return;
    }


    const alasan = prompt("Masukkan alasan pembatalan pembayaran:");
    if (!alasan || !alasan.trim()) {
        return;
    }

    const { error } = await window.db.rpc("batal_pembayaran", {
        p_id_detail: idDetail,
        p_alasan: alasan.trim()
    });


    if (error) {

        console.error("Gagal menghapus pembayaran:", error);

        alert(
            "Pembayaran gagal dibatalkan.\n\n" +
            error.message
        );

        return;

    }


    alert(
        "Pembayaran berhasil dibatalkan."
    );


    await refreshSemuaData();

}


// ==========================================================
// ==========================================================
// DASHBOARD
// ==========================================================
// ==========================================================

async function loadDashboard() {

    if (currentUserRole === "viewer") {
        await tampilkanDashboardSimulasi();
        return;
    }

    if (!window.db) {
        return;
    }


    // Total Supplier
    const {
        count: totalSupplier,
        error: errorSupplier
    } =
        await window.db
            .from("supplier")
            .select(
                "*",
                {
                    count: "exact",
                    head: true
                }
            );


    if (errorSupplier) {

        console.error(
            "Dashboard supplier:",
            errorSupplier
        );

    }


    // Semua Utang
    const { data: utang, error: errorUtang } =
        await ambilSemuaHalaman(function () {
            return window.db.from("utang")
                .select("jumlah_utang")
                .is("dibatalkan_at", null)
                .order("id_utang", { ascending: true });
        });


    if (errorUtang) {

        console.error(
            "Dashboard utang:",
            errorUtang
        );

    }


    // Semua Pembayaran
    const { data: pembayaran, error: errorBayar } =
        await ambilSemuaHalaman(function () {
            return window.db.from("detail_pembayaran")
                .select("jumlah_bayar, dibatalkan_at, pembayaran(dibatalkan_at)")
                .order("id_detail", { ascending: true });
        });


    if (errorBayar) {

        console.error(
            "Dashboard pembayaran:",
            errorBayar
        );

    }

    if (errorSupplier || errorUtang || errorBayar) {
        ["totalSupplier", "totalUtang", "totalDibayar", "sisaUtang",
            "utangLewatTempo", "utangJatuhTempo7Hari"].forEach(function (id) {
            const element = document.getElementById(id);
            if (element) element.textContent = "Gagal dimuat";
        });
        return;
    }


    const totalUtang =
        (utang || []).reduce(
            function (total, item) {

                return total +
                    Number(
                        item.jumlah_utang || 0
                    );

            },
            0
        );


    const totalDibayar =
        (pembayaran || []).reduce(
            function (total, item) {
                if (item.dibatalkan_at || item.pembayaran?.dibatalkan_at) return total;
                return total +
                    Number(
                        item.jumlah_bayar || 0
                    );

            },
            0
        );


    const sisaUtang =
        Math.max(
            totalUtang -
            totalDibayar,
            0
        );


    const elSupplier =
        document.getElementById(
            "totalSupplier"
        );


    const elUtang =
        document.getElementById(
            "totalUtang"
        );


    const elDibayar =
        document.getElementById(
            "totalDibayar"
        );


    const elSisa =
        document.getElementById(
            "sisaUtang"
        );


    if (elSupplier) {

        elSupplier.textContent =
            totalSupplier || 0;

    }


    if (elUtang) {

        elUtang.textContent =
            formatRupiah(
                totalUtang
            );

    }


    if (elDibayar) {

        elDibayar.textContent =
            formatRupiah(
                totalDibayar
            );

    }


    if (elSisa) {

        elSisa.textContent =
            formatRupiah(
                sisaUtang
            );

    }

    await tampilkanRingkasanJatuhTempo();
    await tampilkanGrafikUtangPembayaran();
    await tampilkanPengingatJatuhTempo();

}

async function tampilkanDashboardSimulasi() {
    const utangAktif = dataUtang.filter(function (utang) {
        return !utang.dibatalkan_at;
    });
    const pembayaranAktif = dataPembayaran.filter(function (detail) {
        return !detail.dibatalkan_at &&
            !detail.pembayaran?.dibatalkan_at &&
            !detail.utang?.dibatalkan_at;
    });
    const totalUtang = utangAktif.reduce(function (total, utang) {
        return total + Number(utang.jumlah_utang || 0);
    }, 0);
    const totalBayar = pembayaranAktif.reduce(function (total, detail) {
        return total + Number(detail.jumlah_bayar || 0);
    }, 0);

    document.getElementById("totalSupplier").textContent =
        String(dataSupplier.length);
    document.getElementById("totalUtang").textContent =
        formatRupiah(totalUtang);
    document.getElementById("totalDibayar").textContent =
        formatRupiah(totalBayar);
    document.getElementById("sisaUtang").textContent =
        formatRupiah(Math.max(totalUtang - totalBayar, 0));

    await tampilkanRingkasanJatuhTempo();
    tampilkanGrafikSimulasi();
    tampilkanPengingatSimulasi();
}

function tampilkanGrafikSimulasi() {
    const container = document.getElementById("grafikUtangPembayaran");
    if (!container) {
        return;
    }

    const bulan = [];
    const sekarang = new Date(tanggalHariIniJakarta() + "T12:00:00+07:00");
    for (let i = 5; i >= 0; i--) {
        const tanggal = new Date(
            sekarang.getFullYear(),
            sekarang.getMonth() - i,
            1
        );
        bulan.push({
            key: `${tanggal.getFullYear()}-${String(tanggal.getMonth() + 1).padStart(2, "0")}`,
            label: tanggal.toLocaleDateString("id-ID", {
                month: "short",
                year: "numeric"
            }),
            utang: 0,
            bayar: 0
        });
    }

    dataUtang.forEach(function (utang) {
        const baris = bulan.find(function (item) {
            return item.key === String(utang.tanggal_utang || "").slice(0, 7);
        });
        if (baris && !utang.dibatalkan_at) {
            baris.utang += Number(utang.jumlah_utang || 0);
        }
    });

    dataPembayaran.forEach(function (detail) {
        const pembayaran = detail.pembayaran || {};
        const baris = bulan.find(function (item) {
            return item.key === String(pembayaran.tanggal_pembayaran || "").slice(0, 7);
        });
        if (baris && !detail.dibatalkan_at && !pembayaran.dibatalkan_at) {
            baris.bayar += Number(detail.jumlah_bayar || 0);
        }
    });

    const maksimum = Math.max(...bulan.map(function (item) {
        return Math.max(item.utang, item.bayar);
    }), 1);
    container.innerHTML = bulan.map(function (item) {
        return `<div class="trend-month">
            <div class="trend-bars">
                <span class="trend-bar utang" style="height:${Math.round(item.utang / maksimum * 100)}%"></span>
                <span class="trend-bar bayar" style="height:${Math.round(item.bayar / maksimum * 100)}%"></span>
            </div>
            <strong>${escapeHtml(item.label)}</strong>
            <small>Utang ${formatRupiah(item.utang)}</small>
            <small>Bayar ${formatRupiah(item.bayar)}</small>
        </div>`;
    }).join("");
}

function tampilkanPengingatSimulasi() {
    const list = document.getElementById("daftarPengingat");
    const count = document.getElementById("jumlahPengingat");
    if (!list || !count) {
        return;
    }

    const totals = {};
    dataPembayaran.forEach(function (detail) {
        if (detail.dibatalkan_at || detail.pembayaran?.dibatalkan_at) {
            return;
        }
        totals[detail.id_utang] =
            (totals[detail.id_utang] || 0) +
            Number(detail.jumlah_bayar || 0);
    });

    const hariIni = tanggalHariIniJakarta();
    const pengingat = dataUtang
        .map(function (utang) {
            if (!utang.jatuh_tempo || utang.dibatalkan_at) {
                return null;
            }
            const sisa = Math.max(
                Number(utang.jumlah_utang || 0) -
                    Number(totals[utang.id_utang] || 0),
                0
            );
            const hariTersisa = selisihHariTanggal(utang.jatuh_tempo, hariIni);
            return sisa > 0 && hariTersisa <= 7
                ? { utang, sisa, hariTersisa }
                : null;
        })
        .filter(Boolean)
        .sort(function (a, b) {
            return a.hariTersisa - b.hariTersisa;
        });

    count.textContent = String(pengingat.length);
    if (pengingat.length === 0) {
        list.innerHTML =
            '<p class="empty-reminder">Tidak ada utang simulasi yang terlambat atau jatuh tempo dalam 7 hari.</p>';
        return;
    }

    list.innerHTML = pengingat.map(function (item) {
        const labelTempo = item.hariTersisa < 0
            ? `Terlambat ${Math.abs(item.hariTersisa)} hari`
            : item.hariTersisa === 0
                ? "Jatuh tempo hari ini"
                : `${item.hariTersisa} hari lagi`;
        const kelasTempo = item.hariTersisa < 0
            ? "overdue"
            : item.hariTersisa === 0
                ? "due-today"
                : "";
        return `<button type="button" class="reminder-item" data-open-debt>
            <span class="reminder-main">
                <strong>${escapeHtml(item.utang.supplier?.nama_supplier || "-")}</strong>
                <small>Jatuh tempo ${formatTanggal(item.utang.jatuh_tempo)}</small>
            </span>
            <span class="reminder-detail">
                <strong>${formatRupiah(item.sisa)}</strong>
                <small class="${kelasTempo}">${labelTempo}</small>
            </span>
        </button>`;
    }).join("");

    list.querySelectorAll("[data-open-debt]").forEach(function (button) {
        button.addEventListener("click", function () {
            document.querySelector('[data-page="utang"]').click();
        });
    });
}


async function tampilkanRingkasanJatuhTempo() {
    const totalBayar = await ambilTotalPembayaranUtang();
    if (!totalBayar) {
        ["utangLewatTempo", "utangJatuhTempo7Hari"].forEach(function (id) {
            const element = document.getElementById(id);
            if (element) element.textContent = "Gagal dimuat";
        });
        return;
    }
    const hariIni = tanggalHariIniJakarta();
    let lewat = 0;
    let tujuhHari = 0;

    dataUtang.forEach(function (utang) {
        if (utang.dibatalkan_at || !utang.jatuh_tempo) return;
        const sisa = Math.max(
            Number(utang.jumlah_utang || 0) -
            Number(totalBayar[utang.id_utang] || 0),
            0
        );
        if (sisa <= 0) return;
        const jatuhTempo = new Date(utang.jatuh_tempo + "T00:00:00+07:00");
        const posisi = new Date(hariIni + "T00:00:00+07:00");
        const selisih = Math.floor((jatuhTempo - posisi) / 86400000);
        if (selisih < 0) lewat += sisa;
        if (selisih >= 0 && selisih <= 7) tujuhHari += sisa;
    });

    const elLewat = document.getElementById("utangLewatTempo");
    const elTujuh = document.getElementById("utangJatuhTempo7Hari");
    if (elLewat) elLewat.textContent = formatRupiah(lewat);
    if (elTujuh) elTujuh.textContent = formatRupiah(tujuhHari);
}

async function tampilkanGrafikUtangPembayaran() {
    const container = document.getElementById("grafikUtangPembayaran");
    if (!container) return;

    const [utangResult, bayarResult] = await Promise.all([
        ambilSemuaHalaman(function () {
            return window.db.from("utang")
                .select("id_utang, tanggal_utang, jumlah_utang, dibatalkan_at")
                .order("id_utang", { ascending: true });
        }),
        ambilSemuaHalaman(function () {
            return window.db.from("pembayaran")
                .select("id_pembayaran, tanggal_pembayaran, dibatalkan_at")
                .order("id_pembayaran", { ascending: true });
        })
    ]);

    if (utangResult.error || bayarResult.error) {
        container.innerHTML = '<p class="empty">Grafik gagal dimuat.</p>';
        return;
    }

    const detailResult = await ambilSemuaHalaman(function () {
        return window.db.from("detail_pembayaran")
            .select("jumlah_bayar, dibatalkan_at, pembayaran(tanggal_pembayaran, dibatalkan_at)")
            .order("id_detail", { ascending: true });
    });
    if (detailResult.error) {
        container.innerHTML = '<p class="empty">Grafik gagal dimuat.</p>';
        return;
    }

    const bulan = [];
    const sekarang = new Date(tanggalHariIniJakarta() + "T12:00:00+07:00");
    for (let i = 5; i >= 0; i--) {
        const d = new Date(sekarang.getFullYear(), sekarang.getMonth() - i, 1);
        bulan.push({
            key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
            label: d.toLocaleDateString("id-ID", { month: "short", year: "numeric" }),
            utang: 0,
            bayar: 0
        });
    }
    (utangResult.data || []).forEach(function (item) {
        if (item.dibatalkan_at) return;
        const key = String(item.tanggal_utang || "").slice(0, 7);
        const row = bulan.find(function (b) { return b.key === key; });
        if (row) row.utang += Number(item.jumlah_utang || 0);
    });
    (detailResult.data || []).forEach(function (item) {
        if (item.dibatalkan_at || item.pembayaran?.dibatalkan_at) return;
        const tanggal = item.pembayaran?.tanggal_pembayaran || "";
        const key = tanggal.slice(0, 7);
        const row = bulan.find(function (b) { return b.key === key; });
        if (row) row.bayar += Number(item.jumlah_bayar || 0);
    });

    const maksimum = Math.max(...bulan.map(function (b) {
        return Math.max(b.utang, b.bayar);
    }), 1);
    container.innerHTML = bulan.map(function (b) {
        const tinggiUtang = Math.round(b.utang / maksimum * 100);
        const tinggiBayar = Math.round(b.bayar / maksimum * 100);
        return `<div class="trend-month">
            <div class="trend-bars">
                <span class="trend-bar utang" style="height:${tinggiUtang}%"></span>
                <span class="trend-bar bayar" style="height:${tinggiBayar}%"></span>
            </div>
            <strong>${escapeHtml(b.label)}</strong>
            <small>Utang ${formatRupiah(b.utang)}</small>
            <small>Bayar ${formatRupiah(b.bayar)}</small>
        </div>`;
    }).join("");
}

async function tampilkanPengingatJatuhTempo() {

    const list = document.getElementById("daftarPengingat");
    const count = document.getElementById("jumlahPengingat");
    if (!list || !count) {
        return;
    }

    const { data, error } = await ambilSemuaHalaman(function () {
        return window.db.from("detail_pembayaran")
            .select("id_utang, jumlah_bayar, dibatalkan_at, pembayaran(dibatalkan_at)")
            .order("id_detail", { ascending: true });
    });

    if (error) {
        console.error("Gagal memuat data pengingat jatuh tempo:", error);
        count.textContent = "!";
        list.innerHTML =
            '<p class="empty-reminder">Pengingat gagal dimuat. Coba muat ulang halaman.</p>';
        return;
    }

    const totals = {};
    (data || []).forEach(function (detail) {
        if (detail.dibatalkan_at || detail.pembayaran?.dibatalkan_at) return;
        totals[detail.id_utang] =
            (totals[detail.id_utang] || 0) + Number(detail.jumlah_bayar || 0);
    });

    const hariIni = tanggalHariIniJakarta();
    const pengingat = dataUtang
        .filter(function (utang) {
            if (!utang.jatuh_tempo) {
                return false;
            }
            const sisa = Number(utang.jumlah_utang || 0) -
                Number(totals[utang.id_utang] || 0);
            const hariTersisa = selisihHariTanggal(utang.jatuh_tempo, hariIni);
            return sisa > 0 && hariTersisa <= 7;
        })
        .map(function (utang) {
            const hariTersisa = selisihHariTanggal(utang.jatuh_tempo, hariIni);
            const sisa = Math.max(
                Number(utang.jumlah_utang || 0) -
                    Number(totals[utang.id_utang] || 0),
                0
            );
            return { utang, hariTersisa, sisa };
        })
        .sort(function (a, b) {
            return a.hariTersisa - b.hariTersisa;
        });

    count.textContent = String(pengingat.length);
    if (pengingat.length === 0) {
        list.innerHTML =
            '<p class="empty-reminder">Tidak ada utang yang terlambat atau jatuh tempo dalam 7 hari.</p>';
        return;
    }

    list.innerHTML = pengingat.map(function (item) {
        let labelTempo;
        let kelasTempo = "";
        if (item.hariTersisa < 0) {
            labelTempo = `Terlambat ${Math.abs(item.hariTersisa)} hari`;
            kelasTempo = "overdue";
        } else if (item.hariTersisa === 0) {
            labelTempo = "Jatuh tempo hari ini";
            kelasTempo = "due-today";
        } else {
            labelTempo = `${item.hariTersisa} hari lagi`;
        }

        return `
            <button type="button" class="reminder-item" data-open-debt>
                <span class="reminder-main">
                    <strong>${escapeHtml(item.utang.supplier?.nama_supplier || "-")}</strong>
                    <small>Jatuh tempo ${formatTanggal(item.utang.jatuh_tempo)}</small>
                </span>
                <span class="reminder-detail">
                    <strong>${formatRupiah(item.sisa)}</strong>
                    <small class="${kelasTempo}">${labelTempo}</small>
                </span>
            </button>
        `;
    }).join("");

    list.querySelectorAll("[data-open-debt]").forEach(function (button) {
        button.addEventListener("click", function () {
            document.querySelector('[data-page="utang"]').click();
        });
    });

}


// ==========================================================
// LAPORAN UTANG / PEMBAYARAN DAN EKSPOR EXCEL
// ==========================================================

function setupLaporan() {

    const form = document.getElementById("formFilterLaporan");
    form.addEventListener("submit", function (event) {
        event.preventDefault();
        if (document.getElementById("jenisLaporan").value === "aging" &&
            !document.getElementById("laporanDari").value) {
            document.getElementById("laporanDari").value = tanggalHariIniJakarta();
        }
        tampilkanLaporan();
    });
    form.addEventListener("reset", function (event) {
        event.preventDefault();
        document.getElementById("laporanDari").value = "";
        document.getElementById("laporanSampai").value = "";
        document.getElementById("laporanSupplier").value = "";
        document.getElementById("laporanStatus").value = "";
        document.getElementById("laporanMetode").value = "";
        if (document.getElementById("jenisLaporan").value === "aging") {
            document.getElementById("laporanDari").value = tanggalHariIniJakarta();
        }
        perbaruiJenisLaporan();
        tampilkanLaporan();
    });
    document.getElementById("jenisLaporan").addEventListener("change", function () {
        document.getElementById("laporanDari").value = "";
        document.getElementById("laporanSampai").value = "";
        document.getElementById("laporanSupplier").value = "";
        document.getElementById("laporanStatus").value = "";
        document.getElementById("laporanMetode").value = "";
        perbaruiJenisLaporan();
        tampilkanLaporan();
    });
    document.getElementById("exportLaporan")
        .addEventListener("click", eksporLaporanExcel);
    document.getElementById("cetakLaporan")
        .addEventListener("click", cetakLaporan);
    perbaruiJenisLaporan();

}

function cetakLaporan() {
    tampilkanLaporan();
    if (document.getElementById("pesanFilterLaporan").textContent) return;

    const mode = document.getElementById("jenisLaporan").value;
    const tanggalCetak = formatTanggal(tanggalHariIniJakarta());
    const judul = document.getElementById("judulHalamanLaporan").textContent.trim();
    const periode = document.getElementById("konteksLaporan").textContent.trim();
    const filterTambahan = [];
    if (mode === "utang" && document.getElementById("laporanStatus").value) {
        filterTambahan.push(
            `Status: ${document.getElementById("laporanStatus")
                .selectedOptions[0].textContent}`
        );
    }
    if (mode === "pembayaran" && document.getElementById("laporanMetode").value) {
        filterTambahan.push(
            `Metode pembayaran: ${document.getElementById("laporanMetode")
                .selectedOptions[0].textContent}`
        );
    }

    document.getElementById("judulCetakLaporan").textContent = judul;
    document.getElementById("periodeCetakLaporan").textContent = periode;
    const filterCetak = document.getElementById("filterTambahanCetakLaporan");
    filterCetak.textContent = filterTambahan.join(" · ");
    filterCetak.hidden = filterTambahan.length === 0;
    document.getElementById("tanggalCetakLaporan").textContent = tanggalCetak;
    document.getElementById("tanggalTandaTanganCetak").textContent = tanggalCetak;
    const namaPengguna = document.getElementById("userEmail").textContent.trim();
    document.getElementById("penyusunCetakLaporan").textContent =
        namaPengguna && namaPengguna !== "Pengguna"
            ? namaPengguna
            : "Bagian Administrasi";

    const tbody = document.getElementById("tabelLaporan");
    tbody.querySelectorAll(".report-print-total-row").forEach(function (row) {
        row.remove();
    });
    if (mode === "utang" || mode === "pembayaran") {
        const baris = ambilBarisLaporanTerfilter();
        if (baris.length > 0) {
            const total = document.createElement("tr");
            total.className = "report-total report-print-total-row";
            if (mode === "pembayaran") {
                const totalPembayaran = baris.reduce(
                    function (sum, item) { return sum + item.jumlah; },
                    0
                );
                total.innerHTML =
                    `<th colspan="6">Total Pembayaran</th><th class="report-money">${formatRupiah(totalPembayaran)}</th>`;
            } else {
                const totalUtang = baris.reduce(
                    function (sum, item) { return sum + item.jumlah; },
                    0
                );
                const totalTerbayar = baris.reduce(
                    function (sum, item) { return sum + item.terbayar; },
                    0
                );
                const totalSisa = baris.reduce(
                    function (sum, item) { return sum + item.sisa; },
                    0
                );
                total.innerHTML =
                    `<th colspan="6">Total</th><th class="report-money">${formatRupiah(totalUtang)}</th><th class="report-money">${formatRupiah(totalTerbayar)}</th><th class="report-money">${formatRupiah(totalSisa)}</th><th></th>`;
            }
            tbody.appendChild(total);
        }
    }

    const halamanLaporan = document.getElementById("page-laporan");
    halamanLaporan.dataset.printLayout = mode;
    halamanLaporan.classList.toggle("report-print-portrait", mode === "kartu");
    const bersihkanSetelahCetak = function () {
        halamanLaporan.classList.remove("report-print-portrait");
        halamanLaporan.removeAttribute("data-print-layout");
        tbody.querySelectorAll(".report-print-total-row").forEach(function (row) {
            row.remove();
        });
    };
    window.addEventListener("afterprint", bersihkanSetelahCetak, { once: true });
    window.print();
}


function perbaruiJenisLaporan() {
    const mode = document.getElementById("jenisLaporan").value;
    const modePembayaran = mode === "pembayaran";
    const modeAging = mode === "aging";
    const modeKartu = mode === "kartu";
    document.getElementById("filterStatusLaporan").hidden =
        modePembayaran || modeAging || modeKartu;
    document.getElementById("filterMetodeLaporan").hidden =
        !modePembayaran;
    document.getElementById("laporanSampai").closest(".form-group").hidden =
        modeAging;
    document.getElementById("laporanDari").closest(".form-group").hidden =
        false;
    document.getElementById("labelLaporanDari").textContent =
        modeAging ? "Tanggal posisi laporan"
        : modeKartu ? "Tanggal awal periode"
        : modePembayaran ? "Dari tanggal pembayaran" : "Dari tanggal utang";
    document.getElementById("labelLaporanSampai").textContent =
        modeKartu ? "Tanggal akhir periode"
        : modePembayaran ? "Sampai tanggal pembayaran" : "Sampai tanggal utang";
    document.getElementById("laporanSupplier").closest(".form-group").hidden =
        false;
    if (modeAging && !document.getElementById("laporanDari").value) {
        document.getElementById("laporanDari").value = tanggalHariIniJakarta();
    }
    if (modeAging) {
        document.getElementById("deskripsiJenisLaporan").textContent =
            "Pengelompokan umur utang dihitung berdasarkan jumlah hari setelah tanggal jatuh tempo.";
    } else if (modeKartu) {
        document.getElementById("deskripsiJenisLaporan").textContent =
            "Mutasi debit dan kredit disajikan berurutan untuk menelusuri saldo utang supplier.";
    } else if (modePembayaran) {
        document.getElementById("deskripsiJenisLaporan").textContent =
            "Pembayaran dicatat sebagai mutasi debit; hasil mengikuti rentang tanggal dan supplier.";
    } else {
        document.getElementById("deskripsiJenisLaporan").textContent =
            "Rincian utang supplier, pembayaran yang tercatat, dan sisa kewajiban.";
    }
    document.getElementById("deskripsiHalamanLaporan").textContent =
        modeAging
            ? "Pengelompokan sisa utang berdasarkan tanggal jatuh tempo pada posisi laporan."
            : modeKartu
                ? "Riwayat kredit dan debit serta perubahan saldo utang supplier."
                : modePembayaran
                    ? "Rekap transaksi pembayaran yang telah dicatat untuk supplier."
                    : "Rekap utang, pembayaran yang sudah tercatat, dan sisa kewajiban.";
    document.getElementById("judulHalamanLaporan").textContent =
        modeAging ? "Laporan Umur Utang (Aging Schedule)"
        : modeKartu ? "Kartu Utang Supplier"
        : modePembayaran ? "Laporan Pembayaran Supplier"
        : "Laporan Utang Supplier";
    document.getElementById("judulCetakLaporan").textContent =
        document.getElementById("judulHalamanLaporan").textContent;
    document.getElementById("konteksLaporan").hidden = true;
    document.getElementById("ringkasanAging").hidden = !modeAging;
    document.getElementById("ringkasanKartuUtang").hidden = !modeKartu;
    document.querySelectorAll(".debt-summary-only").forEach(function (element) {
        element.hidden = modePembayaran || modeAging || modeKartu;
    });
    document.querySelectorAll(".payment-summary-only").forEach(function (element) {
        element.hidden = !modePembayaran;
    });

    const judul = document.getElementById("judulTabelLaporan");
    judul.textContent = modePembayaran ? "Rincian Pembayaran" : "Rincian Utang";
    const header = modeAging
        ? ["Nama Supplier", "Belum Jatuh Tempo", "1–30 Hari", "31–60 Hari",
            "61–90 Hari", ">90 Hari", "Tanpa Jatuh Tempo", "Total Sisa Utang"]
        : modeKartu
            ? ["Tanggal", "Nomor Referensi", "Keterangan", "Debit", "Kredit", "Saldo Utang"]
            : modePembayaran
                ? ["No", "Supplier", "Tanggal Bayar", "Nomor Referensi",
                    "Keterangan", "Metode", "Jumlah Bayar"]
                : ["No", "Supplier", "Nomor Invoice", "Keterangan",
                    "Tanggal Utang", "Jatuh Tempo", "Jumlah Utang",
                    "Terbayar", "Sisa", "Status"];
    const headerRow = document.querySelector("#page-laporan table thead tr");
    headerRow.innerHTML = header.map(function (label, index) {
        const nominal = modeAging ? index > 0
            : modeKartu ? index >= 3
            : modePembayaran ? index === 6
            : index >= 6 && index <= 8;
        return `<th${nominal ? ' class="report-money"' : ""}>${escapeHtml(label)}</th>`;
    }).join("");

}

function kosongkanHasilLaporan(pesan) {
    const mode = document.getElementById("jenisLaporan").value;
    const colspan = mode === "aging" ? 8 : mode === "kartu" ? 6
        : mode === "pembayaran" ? 7 : 10;
    document.getElementById("tabelLaporan").innerHTML =
        `<tr><td colspan="${colspan}" class="empty">${escapeHtml(pesan)}</td></tr>`;
    document.getElementById("jumlahBarisLaporan").textContent = pesan;
    document.getElementById("ringkasanAging").hidden = true;
    document.getElementById("ringkasanKartuUtang").hidden = true;
    document.querySelectorAll(".debt-summary-only, .payment-summary-only")
        .forEach(function (element) { element.hidden = true; });
    aturKonteksLaporan("");
    window.__laporanAgingExcel = null;
    window.__laporanKartuExcel = null;
}

function aturKonteksLaporan(teks) {
    const konteks = document.getElementById("konteksLaporan");
    konteks.textContent = teks;
    konteks.hidden = !teks;
}


async function loadLaporan() {

    const pesan = document.getElementById("pesanFilterLaporan");
    dataLaporan = [];
    dataLaporanPembayaran = [];
    totalBayarLaporan = {};
    document.getElementById("jumlahBarisLaporan").textContent = "Memuat...";
    document.getElementById("tabelLaporan").innerHTML = `
        <tr><td colspan="8" class="empty">Memuat laporan...</td></tr>
    `;
    pesan.textContent = "Memuat laporan...";

    if (currentUserRole === "viewer") {
        const simulasi = salinDataSimulasiPengunjung();
        dataLaporan = simulasi.utang;
        dataLaporanPembayaran = simulasi.pembayaran;
        dataLaporanPembayaran.forEach(function (detail) {
            if (detail.dibatalkan_at || detail.pembayaran?.dibatalkan_at ||
                detail.utang?.dibatalkan_at) {
                return;
            }
            totalBayarLaporan[detail.id_utang] =
                (totalBayarLaporan[detail.id_utang] || 0) +
                Number(detail.jumlah_bayar || 0);
        });
        isiFilterSupplierLaporan();
        pesan.textContent = "";
        tampilkanLaporan();
        return;
    }

    const [hasilUtang, hasilPembayaran] = await Promise.all([
        ambilSemuaHalaman(function () {
            return window.db.from("utang")
                .select(`
                id_utang,
                id_supplier,
                tanggal_utang,
                jatuh_tempo,
                jumlah_utang,
                nomor_invoice,
                keterangan,
                status,
                dibatalkan_at,
                alasan_batal,
                supplier ( nama_supplier )
            `)
                .order("tanggal_utang", { ascending: false })
                .order("id_utang", { ascending: false });
        }),
        ambilSemuaHalaman(function () {
            return window.db.from("detail_pembayaran")
                .select(`
                id_detail,
                id_utang,
                jumlah_bayar,
                dibatalkan_at,
                alasan_batal,
                pembayaran (
                    id_pembayaran,
                    tanggal_pembayaran,
                    metode_pembayaran,
                    nomor_referensi,
                    keterangan,
                    bukti_path,
                    dibatalkan_at,
                    alasan_batal
                ),
                utang (
                    id_supplier,
                    tanggal_utang,
                    nomor_invoice,
                    keterangan,
                    dibatalkan_at,
                    alasan_batal,
                    supplier ( nama_supplier )
                )
            `)
                .order("id_detail", { ascending: false });
        })
    ]);

    if (hasilUtang.error || hasilPembayaran.error) {
        console.error("Gagal memuat laporan:", {
            utang: hasilUtang.error,
            pembayaran: hasilPembayaran.error
        });
        dataLaporan = [];
        dataLaporanPembayaran = [];
        totalBayarLaporan = {};
        kosongkanHasilLaporan("Laporan gagal dimuat.");
        pesan.textContent =
            "Laporan gagal dimuat. Periksa koneksi dan izin akses database, lalu coba lagi.";
        return;
    }

    dataLaporan = hasilUtang.data || [];
    dataLaporanPembayaran = hasilPembayaran.data || [];
    totalBayarLaporan = {};
    dataLaporanPembayaran.forEach(function (detail) {
        if (detail.dibatalkan_at || detail.pembayaran?.dibatalkan_at ||
            detail.utang?.dibatalkan_at) return;
        totalBayarLaporan[detail.id_utang] =
            (totalBayarLaporan[detail.id_utang] || 0) +
            Number(detail.jumlah_bayar || 0);
    });

    isiFilterSupplierLaporan();
    pesan.textContent = "";
    tampilkanLaporan();

}


function isiFilterSupplierLaporan() {

    const select = document.getElementById("laporanSupplier");
    const nilaiSaatIni = select.value;
    select.replaceChildren(new Option("Semua supplier", ""));
    dataSupplier.forEach(function (supplier) {
        select.appendChild(new Option(
            supplier.nama_supplier,
            supplier.id_supplier
        ));
    });
    if (Array.from(select.options).some(function (option) {
        return option.value === nilaiSaatIni;
    })) {
        select.value = nilaiSaatIni;
    }

}


function statusLaporanUtang(utang) {

    const terbayar = Number(totalBayarLaporan[utang.id_utang] || 0);
    const jumlah = Number(utang.jumlah_utang || 0);
    if (terbayar >= jumlah) {
        return "Lunas";
    }
    return terbayar > 0 ? "Sebagian" : "Belum Lunas";

}


function ambilBarisLaporanTerfilter() {

    const dari = document.getElementById("laporanDari").value;
    const sampai = document.getElementById("laporanSampai").value;
    const idSupplier = document.getElementById("laporanSupplier").value;

    if (document.getElementById("jenisLaporan").value === "pembayaran") {
        const metode = document.getElementById("laporanMetode").value;
        const perPembayaran = new Map();
        dataLaporanPembayaran.forEach(function (detail) {
            const pembayaran = detail.pembayaran || {};
            const utang = detail.utang || {};
            const tanggal = pembayaran.tanggal_pembayaran || "";
            if (detail.dibatalkan_at || pembayaran.dibatalkan_at ||
                utang.dibatalkan_at) return;
            if ((dari && tanggal < dari) || (sampai && tanggal > sampai)) {
                return;
            }
            if (idSupplier && String(utang.id_supplier) !== idSupplier) {
                return;
            }
            if (metode && pembayaran.metode_pembayaran !== metode) {
                return;
            }

            const id = pembayaran.id_pembayaran;
            if (!perPembayaran.has(id)) {
                perPembayaran.set(id, {
                    supplier: new Set(),
                    tanggal,
                    referensi: pembayaran.nomor_referensi || "-",
                    keterangan: pembayaran.keterangan || "Pembayaran utang",
                    metode: pembayaran.metode_pembayaran || "-",
                    jumlah: 0
                });
            }
            const transaksi = perPembayaran.get(id);
            transaksi.supplier.add(utang.supplier?.nama_supplier || "-");
            transaksi.jumlah += Number(detail.jumlah_bayar || 0);
        });
        return Array.from(perPembayaran.values()).map(function (transaksi) {
            return {
                supplier: Array.from(transaksi.supplier).join(", "),
                tanggal: transaksi.tanggal,
                referensi: transaksi.referensi,
                keterangan: transaksi.keterangan,
                metode: transaksi.metode,
                jumlah: transaksi.jumlah
            };
        }).sort(function (a, b) {
            return b.tanggal.localeCompare(a.tanggal) ||
                String(b.referensi).localeCompare(String(a.referensi));
        });
    }

    const status = document.getElementById("laporanStatus").value;
    return dataLaporan
        .filter(function (utang) {
            if (utang.dibatalkan_at) {
                return false;
            }
            if (dari && utang.tanggal_utang < dari) {
                return false;
            }
            if (sampai && utang.tanggal_utang > sampai) {
                return false;
            }
            if (idSupplier && String(utang.id_supplier) !== idSupplier) {
                return false;
            }
            return !status || statusLaporanUtang(utang) === status;
        })
        .map(function (utang) {
            const jumlah = Number(utang.jumlah_utang || 0);
            const terbayar = Number(totalBayarLaporan[utang.id_utang] || 0);
            return {
                supplier: utang.supplier?.nama_supplier || "-",
                nomorInvoice: utang.nomor_invoice || "-",
                keterangan: utang.keterangan || "-",
                tanggal: utang.tanggal_utang,
                jatuhTempo: utang.jatuh_tempo,
                jumlah,
                terbayar,
                sisa: Math.max(jumlah - terbayar, 0),
                status: statusLaporanUtang(utang)
            };
        });

}


function tampilkanLaporan() {

    const pesan = document.getElementById("pesanFilterLaporan");
    const dari = document.getElementById("laporanDari").value;
    const sampai = document.getElementById("laporanSampai").value;
    const mode = document.getElementById("jenisLaporan").value;
    const idSupplier = document.getElementById("laporanSupplier").value;
    const modePembayaran = mode === "pembayaran";
    const modeAging = mode === "aging";
    const modeKartu = mode === "kartu";
    document.getElementById("tanggalPosisiTabelAging").hidden = true;
    document.getElementById("keteranganAgingTabel").hidden = true;
    document.getElementById("ringkasanAging").hidden = !modeAging;
    document.getElementById("ringkasanKartuUtang").hidden = !modeKartu;
    document.querySelectorAll(".debt-summary-only").forEach(function (element) {
        element.hidden = modePembayaran || modeAging || modeKartu;
    });
    document.querySelectorAll(".payment-summary-only").forEach(function (element) {
        element.hidden = !modePembayaran;
    });
    if (modeAging && !dari) {
        document.getElementById("laporanDari").value = tanggalHariIniJakarta();
    }
    if (!modeAging && dari && sampai && dari > sampai) {
        kosongkanHasilLaporan("Perbaiki rentang tanggal untuk melihat laporan.");
        pesan.textContent = "Tanggal awal tidak boleh melewati tanggal akhir.";
        return;
    }

    pesan.textContent = "";
    const filterSupplier = dataSupplier.find(function (item) {
        return String(item.id_supplier) === idSupplier;
    });
    const periode = modeAging
        ? `Tanggal posisi laporan: ${formatTanggal(document.getElementById("laporanDari").value)}`
        : modeKartu
            ? (dari || sampai
                ? `Periode: ${dari ? formatTanggal(dari) : "Sejak awal transaksi"} – ${sampai ? formatTanggal(sampai) : "Tanpa batas akhir"}`
                : "Seluruh Periode Transaksi")
            : (dari || sampai
                ? `Periode: ${dari ? formatTanggal(dari) : "Sejak awal transaksi"} – ${sampai ? formatTanggal(sampai) : "Tanpa batas akhir"}`
                : "Seluruh Periode Transaksi");
    const supplierContext = filterSupplier
        ? `Supplier: ${filterSupplier.nama_supplier} · ${periode}`
        : periode;
    aturKonteksLaporan(supplierContext);
    document.getElementById("judulCetakLaporan").textContent =
        `${document.getElementById("judulHalamanLaporan").textContent} · ${supplierContext}`;

    if (modeAging) {
        tampilkanAgingLaporan(document.getElementById("laporanDari").value);
        return;
    }
    if (modeKartu) {
        tampilkanKartuUtang(dari, sampai);
        return;
    }
    const baris = ambilBarisLaporanTerfilter();
    const tbody = document.getElementById("tabelLaporan");
    const colspan = modePembayaran ? 7 : 10;
    document.getElementById("jumlahBarisLaporan").textContent =
        modePembayaran
            ? `${baris.length} transaksi`
            : `${baris.length} catatan`;

    if (modePembayaran) {
        const totalPembayaran = baris.reduce(
            (total, item) => total + item.jumlah,
            0
        );
        document.getElementById("jumlahLaporanPembayaran").textContent =
            String(baris.length);
        document.getElementById("totalLaporanPembayaran").textContent =
            formatRupiah(totalPembayaran);
    } else {
        const totalUtang = baris.reduce((total, item) => total + item.jumlah, 0);
        const totalTerbayar = baris.reduce((total, item) => total + item.terbayar, 0);
        const totalSisa = baris.reduce((total, item) => total + item.sisa, 0);
        document.getElementById("jumlahLaporanUtang").textContent =
            String(baris.length);
        document.getElementById("totalLaporanUtang").textContent =
            formatRupiah(totalUtang);
        document.getElementById("totalLaporanTerbayar").textContent =
            formatRupiah(totalTerbayar);
        document.getElementById("totalLaporanSisa").textContent =
            formatRupiah(totalSisa);
    }

    if (baris.length === 0) {
        tbody.innerHTML = `
            <tr><td colspan="${colspan}" class="empty">Tidak ada data yang sesuai dengan filter.</td></tr>
        `;
        window.__laporanAgingExcel = null;
        window.__laporanKartuExcel = null;
        return;
    }

    if (modePembayaran) {
        tbody.innerHTML = baris.map(function (item, index) {
            return `
                <tr>
                    <td>${index + 1}</td>
                    <td>${escapeHtml(item.supplier)}</td>
                    <td>${formatTanggal(item.tanggal)}</td>
                    <td>${escapeHtml(item.referensi)}</td>
                    <td>${escapeHtml(item.keterangan)}</td>
                    <td>${escapeHtml(item.metode)}</td>
                    <td class="report-money">${formatRupiah(item.jumlah)}</td>
                </tr>
            `;
        }).join("");
        return;
    }

    tbody.innerHTML = baris.map(function (item, index) {
        const kelasStatus = {
            "Belum Lunas": "belum",
            "Sebagian": "sebagian",
            "Lunas": "lunas"
        }[item.status];
        return `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHtml(item.supplier)}</td>
                <td>${escapeHtml(item.nomorInvoice)}</td>
                <td>${escapeHtml(item.keterangan)}</td>
                <td>${formatTanggal(item.tanggal)}</td>
                <td>${formatTanggal(item.jatuhTempo)}</td>
                <td class="report-money">${formatRupiah(item.jumlah)}</td>
                <td class="report-money">${formatRupiah(item.terbayar)}</td>
                <td class="report-money">${formatRupiah(item.sisa)}</td>
                <td><span class="status ${kelasStatus}">${item.status}</span></td>
            </tr>
        `;
    }).join("");

}

function hitungSisaPadaTanggal(idUtang, posisiTanggal) {
    const utang = dataLaporan.find(function (item) {
        return Number(item.id_utang) === Number(idUtang);
    });
    if (!utang || (utang.tanggal_utang && utang.tanggal_utang > posisiTanggal) ||
        (tanggalEfektifJakarta(utang.dibatalkan_at) &&
            tanggalEfektifJakarta(utang.dibatalkan_at) <= posisiTanggal)) {
        return 0;
    }
    let terbayar = 0;
    dataLaporanPembayaran.forEach(function (detail) {
        if (Number(detail.id_utang) !== Number(idUtang)) return;
        const tanggal = detail.pembayaran?.tanggal_pembayaran || "";
        const tanggalBatal = tanggalEfektifJakarta(
            detail.dibatalkan_at || detail.pembayaran?.dibatalkan_at
        );
        if (tanggal && tanggal <= posisiTanggal &&
            (!tanggalBatal || tanggalBatal > posisiTanggal)) {
            terbayar += Number(detail.jumlah_bayar || 0);
        }
    });
    return Math.max(Number(utang.jumlah_utang || 0) - terbayar, 0);
}

function tampilkanAgingLaporan(posisiTanggal) {
    const tbody = document.getElementById("tabelLaporan");
    const posisi = posisiTanggal || tanggalHariIniJakarta();
    const idSupplier = document.getElementById("laporanSupplier").value;
    const supplier = dataSupplier.find(function (item) {
        return String(item.id_supplier) === idSupplier;
    });
    window.__laporanAgingExcel = null;
    window.__laporanKartuExcel = null;
    const supplierMap = new Map();
    dataSupplier.forEach(function (supplier) {
        supplierMap.set(String(supplier.id_supplier), {
            nama: supplier.nama_supplier,
            belum: 0, d1: 0, d31: 0, d61: 0, d90: 0, tanpa: 0
        });
    });

    dataLaporan.forEach(function (utang) {
        if (idSupplier && String(utang.id_supplier) !== idSupplier) return;
        const sisa = hitungSisaPadaTanggal(utang.id_utang, posisi);
        if (sisa <= 0) return;
        const nama = utang.supplier?.nama_supplier || "-";
        const key = String(utang.id_supplier);
        if (!supplierMap.has(key)) {
            supplierMap.set(key, { nama, belum: 0, d1: 0, d31: 0, d61: 0, d90: 0, tanpa: 0 });
        }
        const baris = supplierMap.get(key);
        if (!utang.jatuh_tempo) {
            baris.tanpa += sisa;
        } else {
            const terlambat = selisihHariTanggal(posisi, utang.jatuh_tempo);
            if (terlambat <= 0) baris.belum += sisa;
            else if (terlambat <= 30) baris.d1 += sisa;
            else if (terlambat <= 60) baris.d31 += sisa;
            else if (terlambat <= 90) baris.d61 += sisa;
            else baris.d90 += sisa;
        }
    });

    const baris = Array.from(supplierMap.entries())
        .filter(function (entry) {
            const b = entry[1];
            return b.belum + b.d1 + b.d31 + b.d61 + b.d90 + b.tanpa > 0;
        });
    const total = { belum: 0, d1: 0, d31: 0, d61: 0, d90: 0, tanpa: 0 };
    function nominalAging(nilai, kategori) {
        const kelas = Number(nilai) > 0 ? `aging-${kategori}` : "aging-neutral";
        return `<td class="report-money aging-amount ${kelas}">${formatRupiah(nilai)}</td>`;
    }
    const isiBaris = baris.map(function (entry) {
        const b = entry[1];
        Object.keys(total).forEach(function (key) { total[key] += b[key]; });
        const keseluruhan = b.belum + b.d1 + b.d31 + b.d61 + b.d90 + b.tanpa;
        return `<tr><td>${escapeHtml(b.nama)}</td>${nominalAging(b.belum, "current")}${nominalAging(b.d1, "1-30")}${nominalAging(b.d31, "31-60")}${nominalAging(b.d61, "61-90")}${nominalAging(b.d90, "90-plus")}${nominalAging(b.tanpa, "no-due")}<td class="report-money aging-total">${formatRupiah(keseluruhan)}</td></tr>`;
    }).join("");
    const seluruh = total.belum + total.d1 + total.d31 + total.d61 + total.d90 + total.tanpa;
    const terlambat = total.d1 + total.d31 + total.d61 + total.d90;
    const barisTotal = `<tr class="report-total"><th>Total</th>${nominalAging(total.belum, "current")}${nominalAging(total.d1, "1-30")}${nominalAging(total.d31, "31-60")}${nominalAging(total.d61, "61-90")}${nominalAging(total.d90, "90-plus")}${nominalAging(total.tanpa, "no-due")}<th class="report-money">${formatRupiah(seluruh)}</th></tr>`;
    tbody.innerHTML = isiBaris || '<tr><td colspan="8" class="empty">Tidak ada sisa utang pada tanggal posisi laporan.</td></tr>';
    tbody.insertAdjacentHTML("beforeend", barisTotal);
    document.getElementById("judulTabelLaporan").textContent =
        "Ringkasan Umur Utang per Supplier";
    const tanggalPosisiTabel = document.getElementById("tanggalPosisiTabelAging");
    tanggalPosisiTabel.textContent = `Tanggal posisi laporan: ${formatTanggal(posisi)}`;
    tanggalPosisiTabel.hidden = false;
    document.getElementById("keteranganAgingTabel").hidden = false;
    document.getElementById("jumlahBarisLaporan").textContent =
        `${baris.length} supplier; Total sisa ${formatRupiah(seluruh)}`;
    document.getElementById("totalAgingSisa").textContent = formatRupiah(seluruh);
    document.getElementById("totalAgingBelum").textContent = formatRupiah(total.belum);
    document.getElementById("totalAgingTerlambat").textContent = formatRupiah(terlambat);
    document.getElementById("ringkasanAging").hidden = false;
    document.getElementById("ringkasanKartuUtang").hidden = true;
    aturKonteksLaporan(
        `${supplier ? `Supplier: ${supplier.nama_supplier} · ` : ""}Tanggal posisi laporan: ${formatTanggal(posisi)} · Umur dihitung dari tanggal jatuh tempo.`
    );
    document.getElementById("judulCetakLaporan").textContent =
        `Laporan Umur Utang (Aging Schedule) · ${supplier ? `${supplier.nama_supplier} · ` : ""}Tanggal posisi ${formatTanggal(posisi)}`;
    document.querySelectorAll(".debt-summary-only").forEach(function (el) { el.hidden = true; });
    document.querySelectorAll(".payment-summary-only").forEach(function (el) { el.hidden = true; });
    const head = document.querySelector("#page-laporan table thead tr");
    head.innerHTML = "<th>Nama Supplier</th><th class=\"report-money\">Belum Jatuh Tempo</th><th class=\"report-money\">1–30 Hari</th><th class=\"report-money\">31–60 Hari</th><th class=\"report-money\">61–90 Hari</th><th class=\"report-money\">&gt;90 Hari</th><th class=\"report-money\">Tanpa Jatuh Tempo</th><th class=\"report-money\">Total Sisa Utang</th>";
    window.__laporanAgingExcel = {
        rows: baris.map(function (entry) {
            const b = entry[1];
            return [b.nama, b.belum, b.d1, b.d31, b.d61, b.d90, b.tanpa, b.belum + b.d1 + b.d31 + b.d61 + b.d90 + b.tanpa];
        }),
        totalRow: ["Total", total.belum, total.d1, total.d31, total.d61, total.d90, total.tanpa, seluruh]
    };
}

function tampilkanKartuUtang(dari, sampai) {
    const tbody = document.getElementById("tabelLaporan");
    const idSupplier = document.getElementById("laporanSupplier").value;
    window.__laporanAgingExcel = null;
    window.__laporanKartuExcel = null;
    if (!idSupplier) {
        kosongkanHasilLaporan("Pilih supplier terlebih dahulu untuk melihat Kartu Utang Supplier.");
        document.getElementById("pesanFilterLaporan").textContent =
            "Pilih supplier terlebih dahulu untuk menampilkan Kartu Utang Supplier.";
        aturKonteksLaporan("Pilih supplier · " + (dari || sampai
            ? "Periode sesuai filter tanggal"
            : "Seluruh Periode Transaksi"));
        document.getElementById("judulTabelLaporan").textContent =
            "Supplier belum dipilih";
        return;
    }
    const awal = dari || "0001-01-01";
    const akhir = sampai || "9999-12-31";
    const events = [];
    dataLaporan.forEach(function (utang) {
        if (String(utang.id_supplier) !== idSupplier) return;
        const jumlah = Number(utang.jumlah_utang || 0);
        const referensi = utang.nomor_invoice || `UTG-${utang.id_utang}`;
        events.push({
            date: utang.tanggal_utang,
            priority: 1,
            id: `U-${String(utang.id_utang).padStart(16, "0")}`,
            referensi,
            keterangan: utang.keterangan || "Penambahan utang",
            debit: 0,
            kredit: jumlah
        });
        const voidDate = tanggalEfektifJakarta(utang.dibatalkan_at);
        if (voidDate) {
            events.push({
                date: voidDate,
                priority: 3,
                id: `UV-${String(utang.id_utang).padStart(16, "0")}`,
                referensi: `VOID-${referensi}`,
                keterangan: `Pembatalan utang: ${utang.alasan_batal || "tanpa keterangan"}`,
                debit: jumlah,
                kredit: 0
            });
        }
    });

    dataLaporanPembayaran.forEach(function (detail) {
        if (!detail.utang || String(detail.utang.id_supplier) !== idSupplier) return;
        const pembayaran = detail.pembayaran || {};
        const jumlah = Number(detail.jumlah_bayar || 0);
        const ref = pembayaran.nomor_referensi || "-";
        events.push({
            date: pembayaran.tanggal_pembayaran,
            priority: 2,
            id: `P-${String(detail.id_detail).padStart(16, "0")}`,
            referensi: ref,
            keterangan: pembayaran.keterangan || "Pembayaran utang",
            debit: jumlah,
            kredit: 0
        });
        const voidDate = tanggalEfektifJakarta(
            detail.dibatalkan_at || pembayaran.dibatalkan_at
        );
        if (voidDate) {
            events.push({
                date: voidDate,
                priority: 4,
                id: `PV-${String(detail.id_detail).padStart(16, "0")}`,
                referensi: `VOID-${ref}`,
                keterangan: `Pembatalan pembayaran: ${detail.alasan_batal || pembayaran.alasan_batal || "tanpa keterangan"}`,
                debit: 0,
                kredit: jumlah
            });
        }
    });

    events.sort(function (a, b) {
        return (a.date || "").localeCompare(b.date || "") ||
            a.priority - b.priority || a.id.localeCompare(b.id);
    });

    let saldo = 0;
    const eventsBefore = events.filter(function (event) {
        return event.date && event.date < awal;
    });
    eventsBefore.forEach(function (event) {
        saldo += event.kredit - event.debit;
    });
    const saldoAwal = saldo;
    let totalKredit = 0;
    let totalDebit = 0;
    const transaksi = events.filter(function (event) {
        return event.date && event.date >= awal && event.date <= akhir;
    });
    const supplier = dataSupplier.find(function (item) {
        return String(item.id_supplier) === idSupplier;
    });
    const baris = [{ tanggal: awal, referensi: "-", keterangan: "Saldo awal", debit: 0, kredit: 0, saldo: saldoAwal }];
    transaksi.forEach(function (item) {
        saldo += item.kredit - item.debit;
        totalKredit += item.kredit;
        totalDebit += item.debit;
        baris.push({
            tanggal: item.date,
            referensi: item.referensi,
            keterangan: item.keterangan,
            debit: item.debit,
            kredit: item.kredit,
            saldo
        });
    });
    const head = document.querySelector("#page-laporan table thead tr");
    head.innerHTML = "<th>Tanggal</th><th>Nomor Referensi</th><th>Keterangan</th><th class=\"report-money\">Debit</th><th class=\"report-money\">Kredit</th><th class=\"report-money\">Saldo Utang</th>";
    tbody.innerHTML = baris.map(function (item, index) {
        const kelas = index === 0 ? "report-opening-balance" : "";
        return `<tr class="${kelas}"><td>${formatTanggal(item.tanggal === "0001-01-01" ? "" : item.tanggal)}</td><td>${escapeHtml(item.referensi)}</td><td>${escapeHtml(item.keterangan)}</td><td class="report-money">${item.debit ? formatRupiah(item.debit) : "-"}</td><td class="report-money">${item.kredit ? formatRupiah(item.kredit) : "-"}</td><td class="report-money">${formatRupiah(item.saldo)}</td></tr>`;
    }).join("") + `<tr class="report-total"><th colspan="3">Ringkasan Mutasi</th><th class="report-money">${formatRupiah(totalDebit)}</th><th class="report-money">${formatRupiah(totalKredit)}</th><th class="report-money">${formatRupiah(saldoAwal + totalKredit - totalDebit)}</th></tr>`;
    document.getElementById("judulTabelLaporan").textContent =
        `Mutasi Kartu Utang`;
    const saldoAkhir = saldoAwal + totalKredit - totalDebit;
    document.getElementById("saldoAwalKartu").textContent = formatRupiah(saldoAwal);
    document.getElementById("totalDebitKartu").textContent = formatRupiah(totalDebit);
    document.getElementById("totalKreditKartu").textContent = formatRupiah(totalKredit);
    document.getElementById("saldoAkhirKartu").textContent = formatRupiah(saldoAkhir);
    document.getElementById("statusSaldoKartu").textContent = saldoAkhir === 0
        ? "Lunas"
        : saldoAkhir > 0
            ? "Masih Memiliki Saldo Utang"
            : "Saldo kredit perlu direkonsiliasi";
    document.getElementById("statusSaldoKartu").className =
        `report-balance-status ${saldoAkhir === 0 ? "is-paid" : "has-balance"}`;
    document.getElementById("ringkasanKartuUtang").hidden = false;
    document.getElementById("ringkasanAging").hidden = true;
    aturKonteksLaporan(
        `Supplier: ${supplier?.nama_supplier || "-"} · ${dari || sampai
            ? `Periode: ${dari ? formatTanggal(dari) : "Sejak awal transaksi"} – ${sampai ? formatTanggal(sampai) : "Tanpa batas akhir"}`
            : "Seluruh Periode Transaksi"}`
    );
    document.getElementById("judulCetakLaporan").textContent =
        `Kartu Utang Supplier · ${supplier?.nama_supplier || "-"} · ${dari || sampai
            ? `${dari ? formatTanggal(dari) : "Sejak awal transaksi"} – ${sampai ? formatTanggal(sampai) : "Tanpa batas akhir"}`
            : "Seluruh Periode Transaksi"}`;
    document.getElementById("jumlahBarisLaporan").textContent =
        `${supplier?.nama_supplier || "-"} · ${transaksi.length} mutasi transaksi`;
    window.__laporanKartuExcel = {
        rows: baris.map(function (item) {
            return [
                item.tanggal === "0001-01-01" ? null : item.tanggal,
                String(item.referensi || ""),
                item.keterangan,
                item.debit,
                item.kredit,
                item.saldo
            ];
        }),
        totalRow: ["Ringkasan Mutasi", "", "", totalDebit, totalKredit,
            saldoAwal + totalKredit - totalDebit],
        transactionCount: transaksi.length,
        openingBalance: saldoAwal
    };
}


async function eksporLaporanExcel() {
    const pesan = document.getElementById("pesanFilterLaporan");
    if (!roleDapatMengelolaData()) {
        pesan.textContent = "Ekspor Excel hanya tersedia untuk Admin dan Pengelola.";
        return;
    }

    tampilkanLaporan();
    if (pesan.textContent) return;

    if (!window.ExcelJS) {
        console.error("ExcelJS tidak berhasil dimuat.");
        pesan.textContent =
            "Library Excel tidak berhasil dimuat. Periksa koneksi, lalu muat ulang halaman.";
        return;
    }

    const mode = document.getElementById("jenisLaporan").value;
    const modePembayaran = mode === "pembayaran";
    const namaLaporan = document.getElementById("judulHalamanLaporan")
        .textContent.trim();
    const periode = document.getElementById("konteksLaporan").textContent.trim() ||
        "Seluruh Periode Transaksi";
    let columns;
    let rows;
    let totalRow;
    let dateColumns = [];
    let currencyColumns = [];
    let textColumns = [];
    let wrapColumns = [];
    let statusColumn = null;
    let totalLabelMergeThrough = 0;
    let baseFileName;

    if (mode === "aging") {
        const data = window.__laporanAgingExcel;
        if (!data || data.rows.length === 0) {
            pesan.textContent = "Tidak ada data untuk diekspor.";
            return;
        }
        columns = ["Nama Supplier", "Belum Jatuh Tempo", "1-30 Hari",
            "31-60 Hari", "61-90 Hari", ">90 Hari", "Tanpa Jatuh Tempo",
            "Total Sisa Utang"];
        rows = data.rows;
        totalRow = data.totalRow;
        currencyColumns = [2, 3, 4, 5, 6, 7, 8];
        baseFileName = "laporan-aging-utang";
    } else if (mode === "kartu") {
        const data = window.__laporanKartuExcel;
        if (!data || (data.transactionCount === 0 && data.openingBalance === 0)) {
            pesan.textContent = "Tidak ada data untuk diekspor.";
            return;
        }
        columns = ["Tanggal", "Nomor Referensi", "Keterangan", "Debit",
            "Kredit", "Saldo Utang"];
        rows = data.rows;
        totalRow = data.totalRow;
        dateColumns = [1];
        currencyColumns = [4, 5, 6];
        textColumns = [2];
        wrapColumns = [3];
        baseFileName = "kartu-utang-supplier";
    } else {
        const baris = ambilBarisLaporanTerfilter();
        if (baris.length === 0) {
            pesan.textContent = "Tidak ada data untuk diekspor.";
            return;
        }
        if (modePembayaran) {
            columns = ["No", "Supplier", "Tanggal Pembayaran",
                "Nomor Referensi", "Keterangan", "Metode Pembayaran",
                "Jumlah Pembayaran"];
            rows = baris.map(function (item, index) {
                return [index + 1, item.supplier, item.tanggal || "",
                    String(item.referensi || ""), item.keterangan, item.metode,
                    item.jumlah];
            });
            totalRow = ["TOTAL", "", "", "", "", "",
                baris.reduce(function (total, item) {
                    return total + item.jumlah;
                }, 0)];
            dateColumns = [3];
            currencyColumns = [7];
            textColumns = [4];
            wrapColumns = [5];
            totalLabelMergeThrough = 6;
            baseFileName = "laporan-pembayaran";
        } else {
            columns = ["No", "Supplier", "Nomor Invoice", "Keterangan",
                "Tanggal Utang", "Jatuh Tempo", "Jumlah Utang", "Terbayar",
                "Sisa Utang", "Status"];
            rows = baris.map(function (item, index) {
                return [index + 1, item.supplier,
                    String(item.nomorInvoice || ""), item.keterangan,
                    item.tanggal || "", item.jatuhTempo || "", item.jumlah,
                    item.terbayar, item.sisa, item.status];
            });
            totalRow = ["TOTAL", "", "", "", "", "",
                baris.reduce(function (total, item) {
                    return total + item.jumlah;
                }, 0),
                baris.reduce(function (total, item) {
                    return total + item.terbayar;
                }, 0),
                baris.reduce(function (total, item) {
                    return total + item.sisa;
                }, 0), ""];
            dateColumns = [5, 6];
            currencyColumns = [7, 8, 9];
            textColumns = [3];
            wrapColumns = [4];
            statusColumn = 10;
            totalLabelMergeThrough = 6;
            baseFileName = "laporan-utang-supplier";
        }
    }

    const tombolEkspor = document.getElementById("exportLaporan");
    tombolEkspor.disabled = true;
    try {
        const workbook = new ExcelJS.Workbook();
        workbook.creator = "PT Fatma Furniture";
        workbook.created = new Date();
        const worksheet = workbook.addWorksheet("Laporan", {
            pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1 }
        });
        const palette = {
            darkBrown: "30231B",
            terracotta: "B66E4B",
            warmBeige: "F0E3D4",
            cream: "F7F3EC",
            offWhite: "FFFDF9",
            mutedBrown: "5B4B3E",
            border: "F0E3D4",
            paid: "E4EFE5",
            partial: "F8EBD8",
            unpaid: "F5E3E1"
        };
        const numberOfColumns = columns.length;
        worksheet.columns = columns.map(function (column, index) {
            const columnNumber = index + 1;
            const longestValue = rows.concat([totalRow]).reduce(
                function (longest, row) {
                    return Math.max(
                        longest,
                        String(row[index] === null || row[index] === undefined
                            ? "" : row[index]).length
                    );
                },
                column.length
            );
            if (wrapColumns.includes(columnNumber)) {
                return { width: Math.min(Math.max(longestValue + 2, 32), 48) };
            }
            if (dateColumns.includes(columnNumber)) return { width: 15 };
            if (currencyColumns.includes(columnNumber)) return { width: 20 };
            if (textColumns.includes(columnNumber)) {
                return { width: Math.min(Math.max(longestValue + 2, 18), 32) };
            }
            if (columnNumber === 1 && (mode === "utang" || modePembayaran)) {
                return { width: 8 };
            }
            if (/Supplier/.test(column)) {
                return { width: Math.min(Math.max(longestValue + 2, 24), 40) };
            }
            if (/Status/.test(column)) return { width: 18 };
            return { width: Math.min(Math.max(longestValue + 2, 12), 36) };
        });

        function formatJudul(rowNumber, text, fillColor, fontColor, fontSize) {
            worksheet.mergeCells(rowNumber, 1, rowNumber, numberOfColumns);
            const row = worksheet.getRow(rowNumber);
            row.height = fontSize === 16 ? 32 : 24;
            for (let columnNumber = 1; columnNumber <= numberOfColumns; columnNumber += 1) {
                const cell = row.getCell(columnNumber);
                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: `FF${fillColor}` }
                };
                cell.border = {
                    bottom: { style: "thin", color: { argb: `FF${palette.border}` } }
                };
            }
            const cell = row.getCell(1);
            cell.value = text;
            cell.font = {
                name: "Aptos",
                size: fontSize,
                bold: true,
                color: { argb: `FF${fontColor}` }
            };
            cell.alignment = { vertical: "middle", horizontal: "left" };
        }

        function borderCell(cell) {
            cell.border = {
                top: { style: "thin", color: { argb: `FF${palette.border}` } },
                bottom: { style: "thin", color: { argb: `FF${palette.border}` } },
                left: { style: "thin", color: { argb: `FF${palette.border}` } },
                right: { style: "thin", color: { argb: `FF${palette.border}` } }
            };
        }

        function parseExcelDate(value) {
            if (!value) return null;
            const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
            if (!match) return String(value);
            return new Date(Date.UTC(
                Number(match[1]),
                Number(match[2]) - 1,
                Number(match[3])
            ));
        }

        formatJudul(1, "PT FATMA FURNITURE", palette.darkBrown, "FFFFFF", 16);
        formatJudul(2, namaLaporan, palette.warmBeige, palette.mutedBrown, 13);
        formatJudul(3, `Periode: ${periode}`, palette.cream, palette.mutedBrown, 10);
        worksheet.addRow([]);
        const headerRowNumber = 5;
        const header = worksheet.addRow(columns);
        header.height = 30;
        header.eachCell({ includeEmpty: true }, function (cell) {
            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: `FF${palette.terracotta}` }
            };
            cell.font = { name: "Aptos", bold: true, color: { argb: "FFFFFFFF" } };
            cell.alignment = {
                vertical: "middle",
                horizontal: "center",
                wrapText: true
            };
            borderCell(cell);
        });

        rows.forEach(function (values, rowIndex) {
            const rowValues = values.map(function (value, columnIndex) {
                return dateColumns.includes(columnIndex + 1)
                    ? parseExcelDate(value)
                    : value;
            });
            const row = worksheet.addRow(rowValues);
            const rowColor = rowIndex % 2 === 0
                ? palette.offWhite
                : palette.cream;
            let wrappedLines = 1;
            for (let columnNumber = 1; columnNumber <= numberOfColumns; columnNumber += 1) {
                const cell = row.getCell(columnNumber);
                const value = values[columnNumber - 1];
                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: `FF${rowColor}` }
                };
                cell.font = { name: "Aptos", color: { argb: `FF${palette.mutedBrown}` } };
                cell.alignment = {
                    vertical: "middle",
                    horizontal: currencyColumns.includes(columnNumber) ||
                        typeof value === "number" ? "right" : "left",
                    wrapText: wrapColumns.includes(columnNumber)
                };
                if (dateColumns.includes(columnNumber)) {
                    cell.numFmt = "dd/mm/yyyy";
                }
                if (currencyColumns.includes(columnNumber)) {
                    cell.numFmt = '"Rp" #,##0';
                }
                if (textColumns.includes(columnNumber) && value !== null &&
                    value !== undefined) {
                    cell.value = String(value);
                    cell.numFmt = "@";
                }
                if (wrapColumns.includes(columnNumber)) {
                    const width = worksheet.getColumn(columnNumber).width || 42;
                    wrappedLines = Math.max(
                        wrappedLines,
                        Math.ceil(String(value || "").length / width)
                    );
                }
                if (statusColumn === columnNumber) {
                    const statusColors = {
                        "Lunas": palette.paid,
                        "Sebagian": palette.partial,
                        "Belum Lunas": palette.unpaid
                    };
                    const statusColor = statusColors[String(value)];
                    if (statusColor) {
                        cell.fill = {
                            type: "pattern",
                            pattern: "solid",
                            fgColor: { argb: `FF${statusColor}` }
                        };
                    }
                }
                borderCell(cell);
            }
            row.height = Math.min(60, Math.max(22, 16 * wrappedLines));
        });

        const lastDataRowNumber = headerRowNumber + rows.length;
        worksheet.autoFilter = {
            from: { row: headerRowNumber, column: 1 },
            to: { row: lastDataRowNumber, column: numberOfColumns }
        };
        const total = worksheet.addRow(totalRow);
        total.height = 26;
        if (totalLabelMergeThrough > 1) {
            worksheet.mergeCells(total.number, 1, total.number, totalLabelMergeThrough);
        }
        for (let columnNumber = 1; columnNumber <= numberOfColumns; columnNumber += 1) {
            const cell = total.getCell(columnNumber);
            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: `FF${palette.warmBeige}` }
            };
            cell.font = { name: "Aptos", bold: true, color: { argb: `FF${palette.mutedBrown}` } };
            cell.alignment = {
                vertical: "middle",
                horizontal: currencyColumns.includes(columnNumber) ||
                    typeof cell.value === "number" ? "right" : "left",
                wrapText: true
            };
            if (currencyColumns.includes(columnNumber)) {
                cell.numFmt = '"Rp" #,##0';
            }
            borderCell(cell);
        }
        worksheet.views = [{
            state: "frozen",
            ySplit: headerRowNumber,
            topLeftCell: `A${headerRowNumber + 1}`
        }];

        const buffer = await workbook.xlsx.writeBuffer();
        const file = new Blob([buffer], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        });
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${baseFileName}-${tanggalHariIniJakarta()}.xlsx`;
        document.body.appendChild(link);
        link.click();
        window.setTimeout(function () {
            URL.revokeObjectURL(url);
            link.remove();
        }, 1000);
        pesan.textContent =
            `${rows.length} baris data berhasil diekspor ke Excel (${namaLaporan}).`;
    } catch (error) {
        console.error("Gagal membuat file Excel laporan:", error);
        pesan.textContent =
            "File Excel gagal dibuat. Periksa koneksi, lalu coba lagi.";
    } finally {
        tombolEkspor.disabled = false;
    }
}


// ==========================================================
// AUDIT LOG (ADMIN)
// ==========================================================

function setupAudit() {

    document.getElementById("muatUlangAudit").addEventListener(
        "click",
        loadAudit
    );

}


async function loadAudit() {

    const tbody = document.getElementById("tabelAudit");
    const jumlah = document.getElementById("jumlahBarisAudit");
    if (currentUserRole !== "admin") {
        jumlah.textContent = "Akses hanya untuk admin.";
        return;
    }

    tbody.innerHTML =
        '<tr><td colspan="6" class="empty">Memuat aktivitas...</td></tr>';
    jumlah.textContent = "Memuat aktivitas...";
    const { data, error } = await window.db
        .from("audit_logs")
        .select(`
            id_audit,
            actor_id,
            actor_email,
            action,
            table_name,
            record_id,
            changed_at,
            old_data,
            new_data
        `)
        .order("changed_at", { ascending: false })
        .limit(200);

    if (error) {
        console.error("Gagal memuat log aktivitas:", error);
        jumlah.textContent = "Log aktivitas gagal dimuat.";
        tbody.innerHTML =
            '<tr><td colspan="6" class="empty">Tidak dapat memuat log aktivitas.</td></tr>';
        return;
    }

    const logs = data || [];
    jumlah.textContent = `${logs.length} aktivitas terbaru`;
    if (logs.length === 0) {
        tbody.innerHTML =
            '<tr><td colspan="6" class="empty">Belum ada aktivitas tercatat.</td></tr>';
        return;
    }

    tbody.innerHTML = logs.map(function (log) {
        const waktu = new Date(log.changed_at);
        const rincian = {
            sebelum: log.old_data,
            sesudah: log.new_data
        };
        return `
            <tr>
                <td>${escapeHtml(Number.isNaN(waktu.getTime())
                    ? log.changed_at
                    : waktu.toLocaleString("id-ID"))}</td>
                <td>${escapeHtml(log.actor_email || log.actor_id || "Sistem")}</td>
                <td>${escapeHtml(log.action)}</td>
                <td>${escapeHtml(log.table_name)}</td>
                <td>${escapeHtml(log.record_id)}</td>
                <td>
                    <details class="audit-details">
                        <summary>Lihat perubahan</summary>
                        <pre>${escapeHtml(JSON.stringify(rincian, null, 2))}</pre>
                    </details>
                </td>
            </tr>
        `;
    }).join("");

}
