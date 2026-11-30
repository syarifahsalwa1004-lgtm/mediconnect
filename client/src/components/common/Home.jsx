import { Link } from "react-router-dom";
import {
  Bell,
  CalendarCheck,
  Clock,
  FileText,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  BadgeCheck,
} from "lucide-react";
import { homePathFor, useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

const FEATURES = [
  { icon: ShieldCheck, title: "Akun Aman & Terproteksi", text: "Autentikasi JWT dengan enkripsi kata sandi bcrypt serta kontrol akses berbasis peran." },
  { icon: Search, title: "Temukan Dokter Tepat", text: "Filter dokter berdasarkan spesialisasi, kota, tanggal praktik, rating, dan biaya konsultasi." },
  { icon: Clock, title: "Slot Waktu Real-Time", text: "Lihat jam praktik yang tersedia secara langsung tanpa khawatir jadwal bentrok atau double booking." },
  { icon: FileText, title: "Bagikan Dokumen Medis", text: "Lampirkan hasil lab atau rujukan. Hanya Anda, dokter terkait, dan admin yang dapat mengaksesnya." },
  { icon: CalendarCheck, title: "Dashboard Dokter", text: "Dokter mengonfirmasi permintaan dalam 1 klik, memantau kalender mingguan, dan mengisi catatan kunjungan." },
  { icon: BadgeCheck, title: "Dokter Terverifikasi", text: "Setiap dokter diverifikasi nomor STR dan lisensinya oleh admin sebelum tampil di platform." },
];

const STEPS = [
  { n: 1, title: "Buat Akun Pasien", text: "Daftar gratis dalam hitungan detik untuk mulai memesan." },
  { n: 2, title: "Pilih Dokter", text: "Cari dokter di Jakarta, Bandung, Surabaya, Yogyakarta, atau Medan." },
  { n: 3, title: "Tentukan Jadwal", text: "Pilih slot waktu yang tersedia dan unggah dokumen bila perlu." },
  { n: 4, title: "Konsultasi & Ulasan", text: "Terima notifikasi konfirmasi, catatan medis, lalu beri ulasan." },
];

export default function Home() {
  const { user } = useAuth();
  const { dark, toggle } = useTheme();

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <nav className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-8 lg:px-16 py-3.5 bg-white/90 dark:bg-slate-950/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <Link to="/" className="inline-flex items-center gap-2.5 font-extrabold text-xl text-slate-900 dark:text-white">
          <span className="w-9 h-9 rounded-xl bg-[#0F9D8A] text-white grid place-items-center shadow-sm">
            <Plus className="w-5 h-5 stroke-[2.75]" />
          </span>
          MediConnect
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"
            aria-label="Ubah tema"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <Link
              to={homePathFor(user)}
              className="px-4 py-2 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] text-white text-sm font-semibold transition"
            >
              Ke Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl border border-[#0F9D8A] text-[#0F9D8A] hover:bg-[#0F9D8A]/10 text-sm font-semibold transition"
              >
                Masuk
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] text-white text-sm font-semibold transition"
              >
                Daftar
              </Link>
            </>
          )}
        </div>
      </nav>

      <header className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center px-4 sm:px-8 lg:px-16 py-12 lg:py-20 bg-gradient-to-br from-[#0F9D8A]/10 via-white to-white dark:from-[#0F9D8A]/15 dark:via-slate-950 dark:to-slate-950">
        <div className="lg:col-span-7 space-y-5">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0F9D8A]/15 text-[#0a7a6b] dark:text-teal-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" /> Janji Temu Dokter Online Terpercaya
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-slate-900 dark:text-white">
            Buat janji temu dokter <span className="text-[#0F9D8A]">dengan mudah.</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-xl">
            Atur jadwal konsultasi dengan dokter spesialis pilihan Anda hanya dalam beberapa klik, lengkap dengan rekam dokumen medis dan pengingat otomatis.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to={user ? homePathFor(user) : "/register"}
              className="px-6 py-3 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] text-white font-semibold shadow-md shadow-[#0F9D8A]/20 transition"
            >
              Cari Dokter Sekarang
            </Link>
            <a
              href="#cara-kerja"
              className="px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 font-semibold transition"
            >
              Cara Kerja
            </a>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[290px] flex items-center justify-center" aria-hidden="true">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xl">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-full bg-[#0F9D8A]/15 text-[#0F9D8A] font-bold grid place-items-center">
                AK
              </span>
              <div>
                <div className="font-bold text-slate-900 dark:text-white">Dr. Anita Kusuma</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Dokter Umum &middot; Jakarta</div>
              </div>
              <span className="ml-auto px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                Disetujui
              </span>
            </div>
            <hr className="my-4 border-slate-200 dark:border-slate-800" />
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck className="w-4 h-4 text-[#0F9D8A]" /> Besok, 09:30 WIB
              </span>
              <span className="font-semibold text-[#0F9D8A]">Rp 150.000</span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 absolute -top-2 right-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 shadow-lg text-xs font-semibold">
            <Bell className="w-4 h-4 text-amber-500" />
            Janji temu Anda telah disetujui
          </div>
          <div className="hidden sm:flex items-center gap-2 absolute -bottom-2 left-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 shadow-lg text-xs font-semibold">
            <FileText className="w-4 h-4 text-[#0F9D8A]" />
            hasil_lab.pdf terlampir
          </div>
        </div>
      </header>

      <section className="px-4 sm:px-8 lg:px-16 py-16 max-w-7xl mx-auto">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-10 text-slate-900 dark:text-white">
          Semua yang Anda butuhkan untuk konsultasi medis
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:-translate-y-0.5 hover:shadow-lg transition"
              >
                <span className="w-11 h-11 rounded-xl bg-[#0F9D8A]/15 text-[#0F9D8A] grid place-items-center mb-4">
                  <Icon className="w-5 h-5" />
                </span>
                <h3 className="font-bold text-base mb-1.5 text-slate-900 dark:text-white">{f.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">{f.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section id="cara-kerja" className="px-4 sm:px-8 lg:px-16 py-16 bg-slate-50 dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-10 text-slate-900 dark:text-white">
            Cara Kerja MediConnect
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((s) => (
              <div key={s.n} className="text-center">
                <span className="w-11 h-11 rounded-full bg-[#0F9D8A] text-white font-extrabold inline-grid place-items-center mb-3 shadow-sm">
                  {s.n}
                </span>
                <h3 className="font-bold text-base mb-1 text-slate-900 dark:text-white">{s.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
        &copy; {new Date().getFullYear()} MediConnect. Platform Janji Temu Dokter Indonesia.
      </footer>
    </div>
  );
}
