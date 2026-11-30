import api, { errMsg } from "./api";

// "YYYY-MM-DD" for today in the browser's local time
export const todayStr = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const toDateKey = (val) => {
  if (!val) return "";
  if (typeof val === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) return val.toISOString().slice(0, 10);
  return "";
};

export const fmtDate = (date) => {
  const key = toDateKey(date);
  if (!key) return "";
  const d = new Date(`${key}T00:00:00`);
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
};

export const fmtDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "";

export const fmtMoney = (n) =>
  `Rp ${new Intl.NumberFormat("id-ID").format(Number(n) || 0)}`;

export const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

export const STATUS_LABEL = {
  pending: "Menunggu",
  approved: "Disetujui",
  completed: "Selesai",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
};

// Protected document download via JWT Authorization header
export async function downloadDocument(appointment, toast) {
  try {
    const id = appointment.appointmentId || appointment._id;
    const res = await api.get(`/user/appointments/${id}/document`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = appointment.document?.originalName || appointment.originalName || "dokumen";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (e) {
    toast?.(errMsg(e), "danger");
  }
}

// Fetch protected file (e.g. doctor license) as an object URL for preview
export async function fetchProtectedBlob(apiPath) {
  const cleanPath = apiPath.startsWith("/api") ? apiPath.slice(4) : apiPath;
  const res = await api.get(cleanPath, { responseType: "blob" });
  return {
    url: URL.createObjectURL(res.data),
    type: res.data.type || "application/octet-stream",
  };
}
