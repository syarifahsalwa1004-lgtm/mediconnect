import { useEffect, useState } from "react";
import api, { errMsg } from "../../api";
import { useToast } from "../../context/ToastContext";
import { Loader, PageHeader } from "../common/UI";

const CITIES = ["Jakarta", "Bandung", "Surabaya", "Yogyakarta", "Medan"];

export default function DoctorProfile() {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get("/doctor/profile")
      .then(({ data }) => {
        const d = data.data;
        setForm({
          fullName: d.fullName,
          email: d.email,
          phone: d.phone,
          city: d.city || d.address,
          address: d.address,
          specialization: d.specialization,
          experience: d.experience,
          fees: d.fees,
          licenseNumber: d.licenseNumber || "",
          bio: d.bio || "",
          start: d.timings.start,
          end: d.timings.end,
          slotMinutes: d.slotMinutes,
        });
      })
      .catch((e) => toast(errMsg(e), "danger"));
  }, [toast]);

  if (!form) return <Loader />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.start >= form.end) return toast("Jam mulai harus sebelum jam selesai", "danger");
    setBusy(true);
    try {
      const { data } = await api.put("/doctor/profile", {
        phone: form.phone,
        city: form.city,
        address: form.address,
        specialization: form.specialization,
        experience: Number(form.experience),
        fees: Number(form.fees),
        licenseNumber: form.licenseNumber,
        bio: form.bio,
        slotMinutes: Number(form.slotMinutes),
        timings: { start: form.start, end: form.end },
      });
      toast(data.message);
    } catch (err) {
      toast(errMsg(err), "danger");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Profil &amp; Jadwal Praktik" subtitle="Atur informasi klinik, tarif, dan jam praktik yang dapat dipesan pasien." />

      <form onSubmit={submit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Nama Lengkap</label>
            <input value={form.fullName} disabled className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Email</label>
            <input value={form.email} disabled className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Nomor Telepon</label>
            <input name="phone" value={form.phone} onChange={handleChange} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Kota</label>
            <select name="city" value={form.city} onChange={handleChange} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm">
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold mb-1">Alamat Klinik</label>
            <input name="address" value={form.address} onChange={handleChange} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Spesialisasi</label>
            <input name="specialization" value={form.specialization} onChange={handleChange} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Pengalaman (Tahun)</label>
            <input type="number" min="0" name="experience" value={form.experience} onChange={handleChange} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Biaya Konsultasi (Rp)</label>
            <input type="number" min="0" name="fees" value={form.fees} onChange={handleChange} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Nomor STR</label>
            <input name="licenseNumber" value={form.licenseNumber} onChange={handleChange} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Jam Mulai</label>
            <input type="time" name="start" value={form.start} onChange={handleChange} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Jam Selesai</label>
            <input type="time" name="end" value={form.end} onChange={handleChange} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Durasi Per Slot</label>
            <select name="slotMinutes" value={form.slotMinutes} onChange={handleChange} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm">
              {[15, 20, 30, 45, 60].map((m) => (
                <option key={m} value={m}>{m} menit</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold mb-1">Bio</label>
            <textarea name="bio" rows={3} value={form.bio} onChange={handleChange} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={busy}
            className="px-6 py-2.5 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            {busy ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </form>
    </div>
  );
}
