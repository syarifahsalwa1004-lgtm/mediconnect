import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Search,
  Stethoscope,
  Timer,
} from "lucide-react";
import api, { errMsg } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { downloadDocument, fmtDate, fmtMoney } from "../../utils";
import { EmptyState, PageHeader, SkeletonCards, StatusBadge } from "../common/UI";

function useCountdown(targetIso) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!targetIso) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (!targetIso) return null;
  const diff = new Date(targetIso).getTime() - now;
  if (diff <= 0) return { expired: true, days: 0, hours: 0, mins: 0, secs: 0 };
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  return { expired: false, days, hours, mins, secs };
}

export default function UserDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([api.get("/user/appointments"), api.get("/user/documents")])
      .then(([aRes, dRes]) => {
        if (!active) return;
        setAppointments(aRes.data.data || []);
        setDocuments(dRes.data.data || []);
      })
      .catch((e) => active && toast(errMsg(e), "danger"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [toast]);

  const nextAppt = useMemo(() => {
    const now = Date.now();
    return [...appointments]
      .filter((a) => ["approved", "pending"].includes(a.status) && new Date(a.slotStart).getTime() > now)
      .sort((a, b) => new Date(a.slotStart) - new Date(b.slotStart))[0];
  }, [appointments]);

  const countdown = useCountdown(nextAppt?.slotStart);
  const timeline = useMemo(() => appointments.slice(0, 6), [appointments]);

  if (loading) return <SkeletonCards count={3} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Halo, ${user.fullName}`}
        subtitle="Pantau jadwal konsultasi terdekat, riwayat pemeriksaan, dan dokumen medis Anda."
      >
        <Link
          to="/user/doctors"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] text-white text-sm font-semibold transition"
        >
          <Search className="w-4 h-4" /> Cari Dokter
        </Link>
      </PageHeader>

      {/* Kartu Janji Temu Berikutnya + Countdown */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0b2b3a] to-[#0F9D8A] text-white p-6 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
              <CalendarClock className="w-3.5 h-3.5" /> Janji Temu Berikutnya
            </span>

            {nextAppt ? (
              <>
                <h2 className="text-xl sm:text-2xl font-extrabold">
                  Dr. {nextAppt.doctorInfo?.fullName}
                </h2>
                <p className="text-sm text-white/80">
                  {nextAppt.doctorInfo?.specialization} &middot; {fmtDate(nextAppt.dateStr || nextAppt.date)} pukul{" "}
                  {nextAppt.time} WIB &middot; {nextAppt.doctorInfo?.city || nextAppt.doctorInfo?.address}
                </p>
                <div className="pt-1 flex items-center gap-2">
                  <StatusBadge status={nextAppt.status} />
                  <span className="text-xs text-white/80">{fmtMoney(nextAppt.doctorInfo?.fees)}</span>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-xl font-bold">Belum ada janji temu mendatang</h2>
                <p className="text-sm text-white/80">Cari dokter spesialis dan pilih waktu yang paling nyaman untuk Anda.</p>
              </>
            )}
          </div>

          {nextAppt && countdown && !countdown.expired ? (
            <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl px-5 py-4 text-center">
              <div className="flex items-center justify-center gap-1.5 text-xs text-white/80 mb-2">
                <Timer className="w-3.5 h-3.5" /> Hitung Mundur
              </div>
              <div className="flex items-center gap-3">
                {[
                  { v: countdown.days, l: "Hari" },
                  { v: countdown.hours, l: "Jam" },
                  { v: countdown.mins, l: "Menit" },
                  { v: countdown.secs, l: "Detik" },
                ].map((x) => (
                  <div key={x.l} className="min-w-[44px]">
                    <div className="text-2xl font-extrabold tabular-nums">
                      {String(x.v).padStart(2, "0")}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-white/75">{x.l}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <Link
              to="/user/doctors"
              className="px-4 py-2.5 rounded-xl bg-white text-[#0b2b3a] hover:bg-slate-100 text-sm font-bold transition"
            >
              Buat Janji Temu
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Timeline Riwayat */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0F9D8A]" /> Timeline Riwayat Janji Temu
            </h3>
            <Link to="/user/appointments" className="text-xs font-semibold text-[#0F9D8A] hover:underline">
              Lihat Semua
            </Link>
          </div>

          {timeline.length === 0 ? (
            <EmptyState icon={Stethoscope} title="Belum ada riwayat">
              Riwayat konsultasi Anda akan tampil secara berurutan di sini.
            </EmptyState>
          ) : (
            <ol className="relative border-s border-slate-200 dark:border-slate-800 ml-3 space-y-5">
              {timeline.map((a) => (
                <li key={a._id} className="ms-5">
                  <span className="absolute -start-2 mt-1 w-3.5 h-3.5 rounded-full bg-[#0F9D8A] ring-4 ring-white dark:ring-slate-900" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">
                        Dr. {a.doctorInfo?.fullName}{" "}
                        <span className="font-normal text-slate-500 dark:text-slate-400">
                          ({a.doctorInfo?.specialization})
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {fmtDate(a.dateStr || a.date)} &bull; {a.time} WIB
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  {(a.visitNote?.diagnosis || a.notes) && (
                    <div className="mt-2 p-2.5 rounded-xl bg-[#0F9D8A]/10 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0F9D8A] shrink-0 mt-0.5" />
                      <span>{a.visitNote?.diagnosis || a.notes}</span>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Panel Dokumen Medis */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0F9D8A]" /> Dokumen Medis Saya
            </h3>
            <span className="text-xs text-slate-400">{documents.length} file</span>
          </div>

          {documents.length === 0 ? (
            <EmptyState icon={FileText} title="Belum ada dokumen">
              Dokumen yang Anda unggah saat memesan janji temu akan tersimpan aman di sini.
            </EmptyState>
          ) : (
            <div className="space-y-3">
              {documents.map((doc) => (
                <div
                  key={doc._id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate text-slate-900 dark:text-white">
                      {doc.originalName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      Dr. {doc.doctorName} &middot; {fmtDate(doc.dateStr || doc.date)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadDocument(doc, toast)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F9D8A]/10 text-[#0F9D8A] hover:bg-[#0F9D8A]/20 text-xs font-semibold shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
