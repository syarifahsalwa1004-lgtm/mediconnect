import { useCallback, useEffect, useState } from "react";
import { CalendarX, Paperclip, Star, Stethoscope } from "lucide-react";
import api, { errMsg } from "../../api";
import { useToast } from "../../context/ToastContext";
import { downloadDocument, fmtDate, STATUS_LABEL } from "../../utils";
import { EmptyState, Modal, PageHeader, SkeletonTable, StarRating, StatusBadge } from "../common/UI";
import SlotPicker from "./SlotPicker";

const TABS = ["all", "pending", "approved", "completed", "rejected", "cancelled"];

export default function UserAppointments() {
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [resched, setResched] = useState(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reviewFor, setReviewFor] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/user/appointments");
      setAppointments(data.data || []);
    } catch (e) {
      toast(errMsg(e), "danger");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (a) => {
    if (!window.confirm(`Batalkan janji temu dengan Dr. ${a.doctorInfo?.fullName} pada ${fmtDate(a.dateStr || a.date)} pukul ${a.time}?`)) return;
    try {
      const { data } = await api.patch(`/user/appointments/${a._id}/cancel`);
      toast(data.message);
      load();
    } catch (e) {
      toast(errMsg(e), "danger");
    }
  };

  const openResched = (a) => {
    setResched(a);
    setDate("");
    setTime("");
  };

  const submitResched = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.patch(`/user/appointments/${resched._id}/reschedule`, { date, time });
      toast(data.message);
      setResched(null);
      load();
    } catch (err) {
      toast(errMsg(err), "danger");
      setTime("");
    } finally {
      setBusy(false);
    }
  };

  const openReview = (a) => {
    setReviewFor(a);
    setRating(a.review?.rating || 5);
    setComment(a.review?.comment || "");
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post(`/user/appointments/${reviewFor._id}/review`, { rating, comment });
      toast(data.message);
      setReviewFor(null);
      load();
    } catch (err) {
      toast(errMsg(err), "danger");
    } finally {
      setBusy(false);
    }
  };

  const shown = tab === "all" ? appointments : appointments.filter((a) => a.status === tab);

  return (
    <div className="space-y-5">
      <PageHeader title="Janji Temu Saya" subtitle="Kelola jadwal konsultasi, lihat catatan dokter, dan berikan ulasan." />

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const count = t === "all" ? appointments.length : appointments.filter((a) => a.status === t).length;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                tab === t
                  ? "bg-[#0F9D8A] border-[#0F9D8A] text-white"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {t === "all" ? "Semua" : STATUS_LABEL[t]} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <SkeletonTable />
      ) : shown.length === 0 ? (
        <EmptyState icon={CalendarX} title="Belum ada janji temu di kategori ini">
          Cari dokter dan buat janji temu pertama Anda.
        </EmptyState>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Dokter</th>
                  <th className="px-4 py-3.5">Tanggal &amp; Jam</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Detail &amp; Catatan Medis</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {shown.map((a) => {
                  const open = a.status === "pending" || a.status === "approved";
                  return (
                    <tr key={a._id} className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white">Dr. {a.doctorInfo?.fullName}</div>
                        <div className="text-xs text-slate-500">{a.doctorInfo?.specialization}</div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-medium">{fmtDate(a.dateStr || a.date)}</div>
                        <div className="text-xs text-slate-500">{a.time} WIB</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="px-4 py-3.5 max-w-sm space-y-2">
                        {(a.complaint || a.reason) && (
                          <div className="text-xs text-slate-600 dark:text-slate-300">
                            <span className="font-semibold">Keluhan:</span> {a.complaint || a.reason}
                          </div>
                        )}
                        {(a.visitNote?.diagnosis || a.visitNote?.advice || a.notes) && (
                          <div className="p-2.5 rounded-xl bg-[#0F9D8A]/10 border-l-2 border-[#0F9D8A] text-xs space-y-1">
                            <div className="font-bold text-[#0F9D8A] flex items-center gap-1">
                              <Stethoscope className="w-3.5 h-3.5" /> Catatan Kunjungan
                            </div>
                            {a.visitNote?.diagnosis && <div><strong>Diagnosis:</strong> {a.visitNote.diagnosis}</div>}
                            {a.visitNote?.prescription && <div><strong>Resep:</strong> {a.visitNote.prescription}</div>}
                            {(a.visitNote?.advice || a.notes) && (
                              <div><strong>Saran:</strong> {a.visitNote?.advice || a.notes}</div>
                            )}
                            {a.visitNote?.followUpDate && (
                              <div><strong>Kontrol:</strong> {fmtDate(a.visitNote.followUpDate)}</div>
                            )}
                          </div>
                        )}
                        {a.review?.rating && (
                          <div className="flex items-center gap-2 text-xs">
                            <StarRating value={a.review.rating} />
                            <span className="text-slate-500 italic">"{a.review.comment}"</span>
                          </div>
                        )}
                        {a.document?.filename && (
                          <button
                            type="button"
                            onClick={() => downloadDocument(a, toast)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F9D8A] hover:underline"
                          >
                            <Paperclip className="w-3.5 h-3.5" /> {a.document.originalName}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                        {open && (
                          <>
                            <button
                              type="button"
                              onClick={() => openResched(a)}
                              className="px-3 py-1.5 rounded-lg border border-[#0F9D8A] text-[#0F9D8A] hover:bg-[#0F9D8A]/10 text-xs font-semibold"
                            >
                              Jadwal Ulang
                            </button>
                            <button
                              type="button"
                              onClick={() => cancel(a)}
                              className="px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold"
                            >
                              Batalkan
                            </button>
                          </>
                        )}
                        {a.status === "completed" && !a.review?.rating && (
                          <button
                            type="button"
                            onClick={() => openReview(a)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold"
                          >
                            <Star className="w-3.5 h-3.5" /> Beri Ulasan
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Jadwal Ulang */}
      <Modal show={Boolean(resched)} onClose={() => setResched(null)} title="Jadwalkan Ulang Janji Temu">
        {resched && (
          <form onSubmit={submitResched} className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800">
              <div className="font-bold">Dr. {resched.doctorInfo?.fullName}</div>
              <div className="text-xs text-slate-500">
                Jadwal saat ini: {fmtDate(resched.dateStr || resched.date)} pukul {resched.time} WIB
              </div>
            </div>
            <SlotPicker doctorId={resched.doctorId} date={date} onDate={setDate} time={time} onTime={setTime} />
            <p className="text-xs text-slate-500">Dokter akan mengonfirmasi ulang jadwal baru Anda.</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResched(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold"
              >
                Tutup
              </button>
              <button
                type="submit"
                disabled={busy || !time}
                className="px-4 py-2 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] disabled:opacity-50 text-white text-sm font-semibold"
              >
                {busy ? "Menyimpan..." : "Simpan Jadwal Baru"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Ulasan */}
      <Modal show={Boolean(reviewFor)} onClose={() => setReviewFor(null)} title="Beri Ulasan Dokter">
        {reviewFor && (
          <form onSubmit={submitReview} className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800">
              <div className="font-bold">Dr. {reviewFor.doctorInfo?.fullName}</div>
              <div className="text-xs text-slate-500">{reviewFor.doctorInfo?.specialization}</div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Rating Kepuasan</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                  >
                    <Star className={`w-6 h-6 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">Komentar (opsional)</label>
              <textarea
                rows={3}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Bagikan pengalaman konsultasi Anda..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewFor(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] text-white text-sm font-semibold"
              >
                {busy ? "Mengirim..." : "Kirim Ulasan"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
