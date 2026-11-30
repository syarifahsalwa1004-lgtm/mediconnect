import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BellOff, CheckCheck, Trash2 } from "lucide-react";
import api, { errMsg } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { fmtDateTime } from "../../utils";
import { EmptyState, PageHeader } from "./UI";

export default function Notification() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState("unread");
  const [busy, setBusy] = useState(false);

  const unread = [...(user.notification || [])].reverse();
  const read = [...(user.seennotification || [])].reverse();

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
      await refresh();
    } catch (e) {
      toast(errMsg(e), "danger");
    } finally {
      setBusy(false);
    }
  };

  const markAllRead = () => run(async () => toast((await api.post("/user/notifications/read")).data.message));
  const deleteRead = () => run(async () => toast((await api.delete("/user/notifications")).data.message));

  const items = tab === "unread" ? unread : read;

  return (
    <>
      <PageHeader title="Notifikasi" subtitle="Pembaruan mengenai janji temu dan status akun Anda." />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("unread")}
              className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold transition ${
                tab === "unread"
                  ? "bg-[#0F9D8A] text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              Belum Dibaca ({unread.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("read")}
              className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold transition ${
                tab === "read"
                  ? "bg-[#0F9D8A] text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              Sudah Dibaca ({read.length})
            </button>
          </div>

          {tab === "unread" ? (
            <button
              type="button"
              disabled={busy || unread.length === 0}
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] disabled:opacity-50 text-white text-xs font-semibold"
            >
              <CheckCheck className="w-4 h-4" /> Tandai semua telah dibaca
            </button>
          ) : (
            <button
              type="button"
              disabled={busy || read.length === 0}
              onClick={deleteRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50 text-xs font-semibold"
            >
              <Trash2 className="w-4 h-4" /> Hapus semua yang dibaca
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={BellOff} title="Tidak ada notifikasi">
              Semua pemberitahuan terbaru akan muncul di sini.
            </EmptyState>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {items.map((n, idx) => (
              <button
                key={n._id || idx}
                type="button"
                onClick={() => n.onClickPath && navigate(n.onClickPath)}
                className="w-full text-left px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{n.message}</span>
                <span className="text-xs text-slate-400 whitespace-nowrap">{fmtDateTime(n.createdAt)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
