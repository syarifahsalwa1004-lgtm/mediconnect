import { useState } from "react";
import api, { errMsg } from "../../api";
import { useToast } from "../../context/ToastContext";
import { fmtMoney } from "../../utils";
import { Modal } from "../common/UI";
import SlotPicker from "./SlotPicker";

const MAX_BYTES = 5 * 1024 * 1024;

export default function BookingModal({ doctor, initialDate = "", show, onHide, onBooked }) {
  const toast = useToast();
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState("");
  const [complaint, setComplaint] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (f && f.size > MAX_BYTES) {
      toast("Ukuran file maksimal 5 MB", "danger");
      e.target.value = "";
      return;
    }
    setFile(f || null);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!time) return toast("Pilih slot waktu terlebih dahulu", "danger");

    const form = new FormData();
    form.append("doctorId", doctor._id);
    form.append("date", date);
    form.append("time", time);
    form.append("complaint", complaint);
    if (file) form.append("document", file);

    setBusy(true);
    try {
      const { data } = await api.post("/user/appointments", form);
      toast(data.message);
      onBooked?.();
      onHide();
    } catch (err) {
      toast(errMsg(err), "danger");
      setTime("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal show={show} onClose={onHide} title="Buat Janji Temu">
      <form onSubmit={submit} className="space-y-4">
        <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/70">
          <div className="font-bold text-slate-900 dark:text-white">Dr. {doctor.fullName}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {doctor.specialization} &middot; {doctor.city || doctor.address} &middot; {fmtMoney(doctor.fees)}
          </div>
        </div>

        <SlotPicker doctorId={doctor._id} date={date} onDate={setDate} time={time} onTime={setTime} />

        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Keluhan / Catatan Singkat
          </label>
          <textarea
            rows={2}
            maxLength={500}
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
            placeholder="Contoh: demam dan batuk sejak 2 hari lalu"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F9D8A]"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Dokumen Medis (opsional)
          </label>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFile}
            className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#0F9D8A]/10 file:text-[#0F9D8A] file:font-semibold"
          />
          <p className="text-[11px] text-slate-400 mt-1">Format PDF, JPG, atau PNG (maksimal 5 MB).</p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onHide}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-semibold"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy || !time}
            className="px-5 py-2 rounded-xl bg-[#0F9D8A] hover:bg-[#0c8575] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            {busy ? "Mengirim..." : "Konfirmasi Janji"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
