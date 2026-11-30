import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import api, { errMsg } from "../../api";
import { homePathFor, useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

export default function Register() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homePathFor(user)} replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) return toast("Kata sandi minimal 6 karakter", "danger");
    if (form.password !== form.confirm) return toast("Konfirmasi kata sandi tidak cocok", "danger");

    setBusy(true);
    try {
      const { confirm, ...payload } = form; // eslint-disable-line no-unused-vars
      await api.post("/user/register", payload);
      toast("Registrasi berhasil. Silakan masuk.");
      navigate("/login");
    } catch (err) {
      toast(errMsg(err), "danger");
    } finally {
      setBusy(false);
    }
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
          <h2 className="text-4xl font-extrabold leading-tight max-w-md">Layanan kesehatan sesuai jadwal Anda.</h2>
          <p className="mt-4 text-white/80 max-w-md">
            Buat akun pasien gratis untuk mencari dokter di kota Anda, memesan slot waktu, dan menyimpan dokumen medis dengan aman.
          </p>
        </div>
        <div className="text-xs text-white/70">MediConnect Indonesia &bull; Registrasi Pasien</div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4">
          <div className="lg:hidden mb-4">
            <Link to="/" className="inline-flex items-center gap-2 font-extrabold text-xl text-slate-900 dark:text-white">
              <span className="w-8 h-8 rounded-xl bg-[#0F9D8A] text-white grid place-items-center">
                <Plus className="w-4 h-4 stroke-[2.75]" />
              </span>
              MediConnect
            </Link>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Buat Akun Pasien</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Hanya perlu satu menit untuk memulai.</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Nama Lengkap</label>
            <input
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Budi Santoso"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Email</label>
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
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Nomor Telepon</label>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="08123456789"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Kata Sandi</label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Min. 6 karakter"
                autoComplete="new-password"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Konfirmasi</label>
              <input
                type="password"
                name="confirm"
                value={form.confirm}
                onChange={handleChange}
                placeholder="Ulangi sandi"
                autoComplete="new-password"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] disabled:opacity-60 text-white font-semibold transition cursor-pointer"
          >
            {busy ? "Mendaftarkan..." : "Daftar Sekarang"}
          </button>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            Sudah punya akun?{" "}
            <Link to="/login" className="font-semibold text-[#0F9D8A] hover:underline">
              Masuk
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
