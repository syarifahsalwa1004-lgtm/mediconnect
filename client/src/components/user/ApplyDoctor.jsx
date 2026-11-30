import { useEffect, useState } from "react";
import { Hourglass, XOctagon } from "lucide-react";
import api, { errMsg } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { Loader, PageHeader } from "../common/UI";

const CITIES = ["Jakarta", "Bandung", "Surabaya", "Yogyakarta", "Medan"];

export default function ApplyDoctor() {
  const { user } = useAuth();
  const toast = useToast();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [licenseFile, setLicenseFile] = useState(null);
  const [form, setForm] = useState({
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    city: "Jakarta",
    address: "",
    specialization: "",
    experience: "",
    fees: "",
    licenseNumber: "",
    bio: "",
    start: "09:00",
    end: "17:00",
  });

  const load = () =>
    api
      .get("/user/doctor-application")
      .then((res) => setApplication(res.data.data))
      .catch((e) => toast(errMsg(e), "danger"))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.start >= form.end) return toast("Jam mulai harus sebelum jam selesai", "danger");

    const fd = new FormData();
    fd.append("fullName", form.fullName);
    fd.append("email", form.email);
    fd.append("phone", form.phone);
    fd.append("city", form.city);
    fd.append("address", form.address);
    fd.append("specialization", form.specialization);
    fd.append("experience", form.experience);
    fd.append("fees", form.fees);
    fd.append("licenseNumber", form.licenseNumber);
    fd.append("bio", form.bio);
    fd.append("timings", JSON.stringify({ start: form.start, end: form.end }));
    if (licenseFile) fd.append("licenseFile", licenseFile);

    setBusy(true);
    try {
      const { data } = await api.post("/user/apply-doctor", fd);
      toast(data.message);
      load();
    } catch (err) {
      toast(errMsg(err), "danger");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loader />;

  const status = application?.status;
  const canApply = !application || status === "rejected";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Daftar Sebagai Dokter"
        subtitle="Lengkapi informasi praktik dan unggah dokumen STR/lisensi untuk diverifikasi admin."
      />

      {status === "pending" && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 flex items-center gap-3 text-sm">
          <Hourglass className="w-5 h-5 shrink-0" />
          <span>
            Pengajuan Anda sedang <strong>menunggu verifikasi</strong> admin. Anda akan mendapat notifikasi setelah diproses.
          </span>
        </div>
      )}

      {status === "rejected" && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 flex items-center gap-3 text-sm">
          <XOctagon className="w-5 h-5 shrink-0" />
          <span>
            Pengajuan sebelumnya <strong>ditolak</strong>. Anda dapat memperbarui data dan mengajukan ulang.
          </span>
        </div>
      )}

      {canApply && (
        <form onSubmit={submit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Informasi Pribadi</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Nama Lengkap</label>
                <input name="fullName" value={form.fullName} onChange={handleChange} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Email</label>
                <input type="email" name="email" value={form.email} onChange={handleChange} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Nomor Telepon</label>
                <input name="phone" value={form.phone} onChange={handleChange} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Kota Praktik</label>
                <select name="city" value={form.city} onChange={handleChange} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm">
                  {CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold mb-1">Alamat Klinik / Rumah Sakit</label>
                <input name="address" value={form.address} onChange={handleChange} placeholder="Jl. Sudirman No. 12, Jakarta" required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Kredensial &amp; Jadwal Praktik</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Spesialisasi</label>
                <input name="specialization" value={form.specialization} onChange={handleChange} placeholder="Misal: Jantung" required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Pengalaman (Tahun)</label>
                <input type="number" min="0" name="experience" value={form.experience} onChange={handleChange} placeholder="5" required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Biaya Konsultasi (Rp)</label>
                <input type="number" min="0" name="fees" value={form.fees} onChange={handleChange} placeholder="200000" required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Nomor STR / Lisensi</label>
                <input name="licenseNumber" value={form.licenseNumber} onChange={handleChange} placeholder="STR-317420260001" className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Jam Mulai</label>
                <input type="time" name="start" value={form.start} onChange={handleChange} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Jam Selesai</label>
                <input type="time" name="end" value={form.end} onChange={handleChange} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
              </div>
              <div className="md:col-span-3">
                <label className="block text-sm font-semibold mb-1">Bio Singkat</label>
                <textarea name="bio" rows={2} value={form.bio} onChange={handleChange} placeholder="Ceritakan pengalaman klinis dan keahlian Anda..." className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
              </div>
              <div className="md:col-span-3">
                <label className="block text-sm font-semibold mb-1">Unggah File STR / Lisensi (PDF/JPG/PNG, maks 5 MB)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setLicenseFile(e.target.files[0] || null)}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#0F9D8A]/10 file:text-[#0F9D8A] file:font-semibold"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="px-6 py-2.5 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? "Mengirim..." : "Kirim Pengajuan"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
