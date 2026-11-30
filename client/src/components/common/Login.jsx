import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Plus, Shield, Stethoscope, User } from "lucide-react";
import { errMsg } from "../../api";
import { homePathFor, useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

const DEMO_ACCOUNTS = [
  {
    label: "Admin",
    email: "admin@mediconnect.com",
    password: "Admin123!",
    icon: Shield,
    color: "bg-red-500 hover:bg-red-600",
    desc: "Akses penuh platform",
  },
  {
    label: "Dokter",
    email: "dokter@mediconnect.com",
    password: "Dokter123!",
    icon: Stethoscope,
    color: "bg-blue-500 hover:bg-blue-600",
    desc: "Dokter umum, Jakarta",
  },
  {
    label: "Pasien",
    email: "pasien@mediconnect.com",
    password: "Pasien123!",
    icon: User,
    color: "bg-emerald-500 hover:bg-emerald-600",
    desc: "Pasien dengan riwayat",
  },
];

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homePathFor(user)} replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      toast("Berhasil masuk ke akun Anda");
      navigate(homePathFor(u), { replace: true });
    } catch (err) {
      toast(errMsg(err), "danger");
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (account) => {
    setForm({ email: account.email, password: account.password });
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white dark:bg-slate-950">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-[#0b2b3a] to-[#0F9D8A] text-white">
        <Link to="/" className="inline-flex items-center gap-2.5 font-extrabold text-xl text-white">
          <span className="w-9 h-9 rounded-xl bg-white/15 text-white grid place-items-center">
            <Plus className="w-5 h-5 stroke-[2.75]" />
          </span>
          MediConnect
        </Link>
        <div>
          <h2 className="text-4xl font-extrabold leading-tight max-w-md">Kesehatan Anda, satu klik lebih dekat.</h2>
          <p className="mt-4 text-white/80 max-w-md">
            Temukan dokter terpercaya, pilih slot waktu yang tersedia, dan pantau seluruh riwayat kunjungan Anda dalam satu tempat.
          </p>
        </div>
        <div className="text-xs text-white/70">MediConnect Indonesia &bull; Layanan Kesehatan Digital</div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-5">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="lg:hidden mb-4">
              <Link to="/" className="inline-flex items-center gap-2 font-extrabold text-xl text-slate-900 dark:text-white">
                <span className="w-8 h-8 rounded-xl bg-[#0F9D8A] text-white grid place-items-center">
                  <Plus className="w-4 h-4 stroke-[2.75]" />
                </span>
                MediConnect
              </Link>
            </div>

            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Masuk ke Akun</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Selamat datang kembali. Masukkan email dan kata sandi Anda.</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Email</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="nama@contoh.com"
                autoComplete="email"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Kata Sandi</label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Kata sandi Anda"
                autoComplete="current-password"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] disabled:opacity-60 text-white font-semibold transition cursor-pointer"
            >
              {busy ? "Memproses..." : "Masuk"}
            </button>

            <p className="text-center text-sm text-slate-500 dark:text-slate-400">
              Belum punya akun?{" "}
              <Link to="/register" className="font-semibold text-[#0F9D8A] hover:underline">
                Daftar sekarang
              </Link>
            </p>
          </form>

          {/* ── Demo Account Panel (development only) ── */}
          {import.meta.env.DEV && (
            <div className="mt-6 p-4 rounded-xl border-2 border-dashed border-[#0F9D8A]/30 bg-[#0F9D8A]/5 dark:bg-[#0F9D8A]/10">
              <p className="text-xs font-bold text-[#0F9D8A] uppercase tracking-wider mb-3 text-center">
                🧪 Akun Demo (Dev Only)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => fillDemo(acc)}
                      className={`${acc.color} text-white rounded-lg p-2.5 text-center transition transform hover:scale-105 cursor-pointer`}
                    >
                      <Icon className="w-5 h-5 mx-auto mb-1" />
                      <div className="text-xs font-bold">{acc.label}</div>
                      <div className="text-[10px] opacity-80 mt-0.5 leading-tight">{acc.desc}</div>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center mt-2">
                Klik tombol untuk mengisi form, lalu tekan "Masuk"
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
