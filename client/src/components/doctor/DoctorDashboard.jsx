import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarCheck, CalendarDays, Check, Clock, Hourglass, X } from "lucide-react";
import api, { errMsg } from "../../api";
import { useToast } from "../../context/ToastContext";
import { fmtDate } from "../../utils";
import { EmptyState, PageHeader, SkeletonCards, StatusBadge } from "../common/UI";

function addDays(dateStr, offset) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

export default function DoctorDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/doctor/dashboard");
      setData(res.data.data);
    } catch (e) {
      toast(errMsg(e), "danger");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const quickDecision = async (appt, status) => {
    setBusyId(appt._id);
    try {
      const res = await api.post("/doctor/appointments/status", { appointmentId: appt._id, status });
      toast(res.data.message);
      await load();
    } catch (e) {
      toast(errMsg(e), "danger");
    } finally {
      setBusyId(null);
    }
  };

  const weekDays = useMemo(() => {
    if (!data?.summary?.todayDate) return [];
    return Array.from({ length: 7 }).map((_, i) => {
      const dateStr = addDays(data.summary.todayDate, i);
      const items = (data.weeklyAppointments || []).filter((a) => (a.dateStr || "").slice(0, 10) === dateStr);
      return { dateStr, items };
    });
  }, [data]);

  if (loading || !data) return <SkeletonCards count={4} />;

  const s = data.summary;
  const kpis = [
    { label: "Janji Temu Hari Ini", value: s.todayTotal, icon: CalendarDays, accent: "text-[#0F9D8A] bg-[#0F9D8A]/10" },
    { label: "Menunggu Konfirmasi", value: s.pendingTotal, icon: Hourglass, accent: "text-amber-600 bg-amber-100 dark:bg-amber-900/40" },
    { label: "Disetujui Hari Ini", value: s.todayApproved, icon: Check, accent: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/40" },
    { label: "Selesai Hari Ini", value: s.todayCompleted, icon: CalendarCheck, accent: "text-sky-600 bg-sky-100 dark:bg-sky-900/40" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ringkasan Praktik Dokter"
        subtitle={`Ringkasan jadwal hari ini (${fmtDate(s.todayDate)}), antrean 1 klik, dan kalender mingguan.`}
      />

      {/* Ringkasan Hari Ini */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4">
              <span className={`w-12 h-12 rounded-2xl grid place-items-center shrink-0 ${k.accent}`}>
                <Icon className="w-6 h-6" />
              </span>
              <div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{k.value}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{k.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Antrean Setujui / Tolak 1 Klik */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#0F9D8A]" /> Antrean Konfirmasi 1 Klik
          </h3>
          <span className="text-xs text-slate-500">{data.pendingQueue.length} permintaan menunggu</span>
        </div>

        {data.pendingQueue.length === 0 ? (
          <EmptyState icon={CalendarCheck} title="Semua permintaan sudah ditinjau">
            Tidak ada antrean janji temu yang menunggu persetujuan saat ini.
          </EmptyState>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {data.pendingQueue.map((a) => (
              <div key={a._id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm text-slate-900 dark:text-white">{a.userInfo?.fullName}</div>
                  <div className="text-xs text-slate-500">
                    {fmtDate(a.dateStr || a.date)} &bull; {a.time} WIB
                    {(a.complaint || a.reason) && ` — "${a.complaint || a.reason}"`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === a._id}
                    onClick={() => quickDecision(a, "approved")}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Setujui
                  </button>
                  <button
                    type="button"
                    disabled={busyId === a._id}
                    onClick={() => quickDecision(a, "rejected")}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50 text-xs font-semibold cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Tolak
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Kalender Mingguan */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <h3 className="font-bold text-base mb-4 flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[#0F9D8A]" /> Kalender Mingguan (7 Hari ke Depan)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDays.map((day) => (
            <div
              key={day.dateStr}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/70 dark:bg-slate-950/40 min-h-[150px] flex flex-col"
            >
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 pb-2 mb-2 border-b border-slate-200 dark:border-slate-800">
                {fmtDate(day.dateStr)}
              </div>
              {day.items.length === 0 ? (
                <div className="text-[11px] text-slate-400 my-auto text-center">Kosong</div>
              ) : (
                <div className="space-y-2">
                  {day.items.map((item) => (
                    <div key={item._id} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] space-y-1">
                      <div className="font-bold text-[#0F9D8A]">{item.time}</div>
                      <div className="font-semibold truncate">{item.userInfo?.fullName}</div>
                      <StatusBadge status={item.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
