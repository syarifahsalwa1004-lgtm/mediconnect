import { useCallback, useEffect, useState } from "react";
import { Eye, HeartPulse } from "lucide-react";
import api, { errMsg } from "../../api";
import { useToast } from "../../context/ToastContext";
import { fetchProtectedBlob, fmtMoney } from "../../utils";
import { EmptyState, Modal, PageHeader, SkeletonTable, StatusBadge } from "../common/UI";

export default function AdminDoctors() {
  const toast = useToast();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [preview, setPreview] = useState(null); // { doctor, url, type }

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/doctors");
      setDoctors(data.data || []);
    } catch (e) {
      toast(errMsg(e), "danger");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (doctor, status) => {
    setBusyId(doctor._id);
    try {
      const { data } = await api.patch(`/admin/doctors/${doctor._id}/status`, { status });
      toast(data.message);
      await load();
    } catch (e) {
      toast(errMsg(e), "danger");
    } finally {
      setBusyId(null);
    }
  };

  const openLicensePreview = async (doctor) => {
    try {
      const blob = await fetchProtectedBlob(`/admin/doctors/${doctor._id}/license`);
      setPreview({ doctor, ...blob });
    } catch (e) {
      toast(errMsg(e), "danger");
    }
  };

  const closePreview = () => {
    if (preview?.url) URL.revokeObjectURL(preview.url);
    setPreview(null);
  };

  const order = { pending: 0, approved: 1, rejected: 2 };
  const sorted = [...doctors].sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));

  return (
    <div className="space-y-5">
      <PageHeader title="Verifikasi Dokter" subtitle="Tinjau dokumen STR/lisensi sebelum menyetujui dokter agar tampil di pencarian pasien." />

      {loading ? (
        <SkeletonTable />
      ) : sorted.length === 0 ? (
        <EmptyState icon={HeartPulse} title="Belum ada dokter terdaftar" />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Dokter</th>
                  <th className="px-4 py-3.5">Spesialisasi &amp; Kota</th>
                  <th className="px-4 py-3.5">STR / Lisensi</th>
                  <th className="px-4 py-3.5">Tarif</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {sorted.map((d) => (
                  <tr key={d._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold">Dr. {d.fullName}</div>
                      <div className="text-xs text-slate-500">{d.email} &middot; {d.experience} thn</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div>{d.specialization}</div>
                      <div className="text-xs text-slate-500">{d.city || d.address}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-mono">{d.licenseNumber || "-"}</div>
                      {d.licenseFile?.filename ? (
                        <button
                          type="button"
                          onClick={() => openLicensePreview(d)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F9D8A] hover:underline mt-0.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Preview Lisensi
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Belum diunggah</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">{fmtMoney(d.fees)}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                      {d.status !== "approved" && (
                        <button
                          type="button"
                          disabled={busyId === d._id}
                          onClick={() => setStatus(d, "approved")}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Setujui
                        </button>
                      )}
                      {d.status !== "rejected" && (
                        <button
                          type="button"
                          disabled={busyId === d._id}
                          onClick={() => setStatus(d, "rejected")}
                          className="px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-xs font-semibold cursor-pointer"
                        >
                          {d.status === "approved" ? "Cabut" : "Tolak"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal show={Boolean(preview)} onClose={closePreview} title={`Preview Lisensi — Dr. ${preview?.doctor?.fullName || ""}`} maxWidth="max-w-2xl">
        {preview && (
          <div className="space-y-3">
            <div className="text-xs text-slate-500">
              Nomor STR: <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{preview.doctor.licenseNumber || "-"}</span>
            </div>
            {preview.type.includes("pdf") ? (
              <iframe title="Preview Lisensi" src={preview.url} className="w-full h-[460px] rounded-xl border border-slate-200 dark:border-slate-700" />
            ) : (
              <img src={preview.url} alt="Preview Lisensi Dokter" className="w-full max-h-[460px] object-contain rounded-xl border border-slate-200 dark:border-slate-700" />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
