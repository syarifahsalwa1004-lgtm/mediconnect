import { useEffect, useState } from "react";
import { CalendarX, Paperclip } from "lucide-react";
import api, { errMsg } from "../../api";
import { useToast } from "../../context/ToastContext";
import { downloadDocument, fmtDate } from "../../utils";
import { EmptyState, PageHeader, SkeletonTable, StatusBadge } from "../common/UI";

export default function AdminAppointments() {
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/admin/appointments")
      .then((res) => setAppointments(res.data.data || []))
      .catch((e) => toast(errMsg(e), "danger"))
      .finally(() => setLoading(false));
  }, [toast]);

  return (
    <div className="space-y-5">
      <PageHeader title="Semua Janji Temu" subtitle="Riwayat seluruh janji temu pasien dan dokter di platform." />

      {loading ? (
        <SkeletonTable />
      ) : appointments.length === 0 ? (
        <EmptyState icon={CalendarX} title="Belum ada janji temu" />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">ID</th>
                  <th className="px-4 py-3.5">Pasien</th>
                  <th className="px-4 py-3.5">Dokter</th>
                  <th className="px-4 py-3.5">Jadwal</th>
                  <th className="px-4 py-3.5">Dokumen</th>
                  <th className="px-4 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {appointments.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3.5">
                      <code className="text-xs text-slate-500">{a._id.slice(-8)}</code>
                    </td>
                    <td className="px-4 py-3.5 font-medium">{a.userInfo?.fullName}</td>
                    <td className="px-4 py-3.5">
                      <div>Dr. {a.doctorInfo?.fullName}</div>
                      <div className="text-xs text-slate-500">{a.doctorInfo?.specialization}</div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {fmtDate(a.dateStr || a.date)} &middot; {a.time} WIB
                    </td>
                    <td className="px-4 py-3.5">
                      {a.document?.filename ? (
                        <button
                          type="button"
                          onClick={() => downloadDocument(a, toast)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F9D8A] hover:underline"
                        >
                          <Paperclip className="w-3.5 h-3.5" /> Unduh
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Tidak ada</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={a.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
