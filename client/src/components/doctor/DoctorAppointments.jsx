import { useCallback, useEffect, useState } from "react";
import { CalendarX, Paperclip } from "lucide-react";
import api, { errMsg } from "../../api";
import { useToast } from "../../context/ToastContext";
import { downloadDocument, fmtDate, STATUS_LABEL, toDateKey } from "../../utils";
import { EmptyState, Modal, PageHeader, SkeletonTable, StatusBadge } from "../common/UI";

const TABS = ["all", "pending", "approved", "completed", "rejected", "cancelled"];

const EMPTY_NOTE = { diagnosis: "", prescription: "", advice: "", followUpDate: "" };

export default function DoctorAppointments() {
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pending");
  const [notesFor, setNotesFor] = useState(null); // { appointment, mode: "complete" | "edit" }
  const [visitNote, setVisitNote] = useState(EMPTY_NOTE);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/doctor/appointments");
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

  const setStatus = async (a, status, extra = {}) => {
    setBusy(true);
    try {
      const { data } = await api.post("/doctor/appointments/status", { appointmentId: a._id, status, ...extra });
      toast(data.message);
      await load();
      return true;
    } catch (e) {
      toast(errMsg(e), "danger");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const reject = (a) => {
    if (window.confirm(`Tolak janji temu dengan ${a.userInfo?.fullName} pada ${fmtDate(a.dateStr || a.date)} pukul ${a.time}?`)) {
      setStatus(a, "rejected");
    }
  };

  const openNotes = (a, mode) => {
    setNotesFor({ appointment: a, mode });
    setVisitNote({
      diagnosis: a.visitNote?.diagnosis || "",
      prescription: a.visitNote?.prescription || "",
      advice: a.visitNote?.advice || a.notes || "",
      followUpDate: toDateKey(a.visitNote?.followUpDate),
    });
  };

  const saveNotes = async (e) => {
    e.preventDefault();
    const { appointment, mode } = notesFor;
    const payloadNote = {
      ...visitNote,
      followUpDate: visitNote.followUpDate || null,
    };

    let done;
    if (mode === "complete") {
      done = await setStatus(appointment, "completed", { visitNote: payloadNote });
    } else {
      setBusy(true);
      try {
        const { data } = await api.post("/doctor/appointments/notes", {
          appointmentId: appointment._id,
          visitNote: payloadNote,
        });
        toast(data.message);
        await load();
        done = true;
      } catch (err) {
        toast(errMsg(err), "danger");
      } finally {
        setBusy(false);
      }
    }
    if (done) setNotesFor(null);
  };

  const shown = tab === "all" ? appointments : appointments.filter((a) => a.status === tab);

  return (
    <div className="space-y-5">
      <PageHeader title="Janji Temu Pasien" subtitle="Tinjau permintaan masuk, selesaikan konsultasi, dan isi catatan kunjungan medis." />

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
        <EmptyState icon={CalendarX} title="Tidak ada janji temu pada status ini" />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Pasien</th>
                  <th className="px-4 py-3.5">Jadwal</th>
                  <th className="px-4 py-3.5">Keluhan &amp; Dokumen</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {shown.map((a) => (
                  <tr key={a._id} className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold">{a.userInfo?.fullName}</div>
                      <div className="text-xs text-slate-500">{a.userInfo?.phone}</div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-medium">{fmtDate(a.dateStr || a.date)}</div>
                      <div className="text-xs text-slate-500">{a.time} WIB</div>
                    </td>
                    <td className="px-4 py-3.5 max-w-sm space-y-1.5">
                      {(a.complaint || a.reason) && (
                        <div className="text-xs text-slate-600 dark:text-slate-300">
                          <strong>Keluhan:</strong> {a.complaint || a.reason}
                        </div>
                      )}
                      {a.document?.filename ? (
                        <button
                          type="button"
                          onClick={() => downloadDocument(a, toast)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F9D8A] hover:underline"
                        >
                          <Paperclip className="w-3.5 h-3.5" /> {a.document.originalName}
                        </button>
                      ) : (
                        <div className="text-xs text-slate-400">Tanpa dokumen</div>
                      )}
                      {(a.visitNote?.diagnosis || a.notes) && (
                        <div className="p-2 rounded-xl bg-[#0F9D8A]/10 text-xs">
                          <strong>Diagnosis:</strong> {a.visitNote?.diagnosis || a.notes}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                      {a.status === "pending" && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setStatus(a, "approved")}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => reject(a)}
                            className="px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-xs font-semibold"
                          >
                            Tolak
                          </button>
                        </>
                      )}
                      {a.status === "approved" && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => openNotes(a, "complete")}
                            className="px-3 py-1.5 rounded-lg bg-[#0F9D8A] hover:bg-[#0c8575] text-white text-xs font-semibold"
                          >
                            Selesaikan
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => reject(a)}
                            className="px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-xs font-semibold"
                          >
                            Tolak
                          </button>
                        </>
                      )}
                      {a.status === "completed" && (
                        <button
                          type="button"
                          onClick={() => openNotes(a, "edit")}
                          className="px-3 py-1.5 rounded-lg border border-[#0F9D8A] text-[#0F9D8A] hover:bg-[#0F9D8A]/10 text-xs font-semibold"
                        >
                          {a.visitNote?.diagnosis || a.notes ? "Edit Catatan" : "Isi Catatan"}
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

      {/* Modal Form Catatan Kunjungan */}
      <Modal
        show={Boolean(notesFor)}
        onClose={() => setNotesFor(null)}
        title={notesFor?.mode === "complete" ? "Selesaikan & Catat Kunjungan" : "Catatan Kunjungan Medis"}
      >
        {notesFor && (
          <form onSubmit={saveNotes} className="space-y-3.5">
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800">
              <div className="font-bold">{notesFor.appointment.userInfo?.fullName}</div>
              <div className="text-xs text-slate-500">
                {fmtDate(notesFor.appointment.dateStr || notesFor.appointment.date)} pukul {notesFor.appointment.time} WIB
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Diagnosis</label>
              <input
                value={visitNote.diagnosis}
                onChange={(e) => setVisitNote({ ...visitNote, diagnosis: e.target.value })}
                placeholder="Misal: ISPA ringan"
                required={notesFor.mode === "complete"}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Resep / Terapi</label>
              <textarea
                rows={2}
                value={visitNote.prescription}
                onChange={(e) => setVisitNote({ ...visitNote, prescription: e.target.value })}
                placeholder="Misal: Paracetamol 500mg 3x1 sesudah makan"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Saran &amp; Anjuran Medis</label>
              <textarea
                rows={3}
                value={visitNote.advice}
                onChange={(e) => setVisitNote({ ...visitNote, advice: e.target.value })}
                placeholder="Istirahat cukup dan perbanyak minum air putih..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Tanggal Kontrol Berikutnya (opsional)</label>
              <input
                type="date"
                value={visitNote.followUpDate}
                onChange={(e) => setVisitNote({ ...visitNote, followUpDate: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNotesFor(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold"
              >
                Tutup
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] text-white text-sm font-semibold"
              >
                {notesFor.mode === "complete" ? "Tandai Selesai" : "Simpan Catatan"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
