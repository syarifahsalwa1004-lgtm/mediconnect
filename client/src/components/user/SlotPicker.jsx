import { useEffect, useState } from "react";
import api from "../../api";
import { todayStr } from "../../utils";

// Pemilih tanggal + grid slot waktu:
// hijau = tersedia, abu = terisi/lewat, teal (#0F9D8A) = dipilih
export default function SlotPicker({ doctorId, date, onDate, time, onTime }) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!date || !doctorId) {
      setSlots([]);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    api
      .get(`/doctor/${doctorId}/slots`, { params: { date } })
      .then((res) => !cancelled && setSlots(res.data.data || []))
      .catch(() => !cancelled && setSlots([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [doctorId, date]);

  const free = slots.filter((s) => s.available).length;

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          Pilih Tanggal
        </label>
        <input
          type="date"
          value={date}
          min={todayStr()}
          onChange={(e) => {
            onDate(e.target.value);
            onTime("");
          }}
          required
          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Pilih Jam Praktik</span>
          {date && !loading && (
            <span className="text-xs text-slate-500 dark:text-slate-400">{free} slot tersedia</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 mb-2">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Tersedia
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-300 dark:bg-slate-700 inline-block" /> Terisi / Lewat
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#0F9D8A] inline-block" /> Dipilih
          </span>
        </div>

        {!date && <p className="text-xs text-slate-500">Pilih tanggal terlebih dahulu untuk melihat slot waktu.</p>}
        {date && loading && <p className="text-xs text-slate-500">Memuat slot tersedia...</p>}
        {date && !loading && slots.length === 0 && (
          <p className="text-xs text-slate-500">Tidak ada slot pada tanggal ini.</p>
        )}

        <div className="grid grid-cols-4 gap-2">
          {slots.map((s) => {
            const selected = time === s.time;
            let cls =
              "border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 line-through cursor-not-allowed";
            if (selected) {
              cls = "border-[#0F9D8A] bg-[#0F9D8A] text-white shadow-sm cursor-pointer";
            } else if (s.available) {
              cls =
                "border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer";
            }

            return (
              <button
                type="button"
                key={s.time}
                disabled={!s.available}
                onClick={() => onTime(s.time)}
                className={`py-2 rounded-xl border text-xs font-bold transition ${cls}`}
              >
                {s.time}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
