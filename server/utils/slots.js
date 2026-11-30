const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isValidDate = (d) => {
  if (typeof d !== "string" || !DATE_RE.test(d)) return false;
  const parsed = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === d;
};

const isValidTime = (t) => typeof t === "string" && TIME_RE.test(t);

const toMinutes = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

const toHHmm = (n) =>
  `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

// All bookable start times between start and end, e.g. 09:00, 09:30, ...
const buildSlots = (start, end, step = 30) => {
  const slots = [];
  for (let t = toMinutes(start); t + step <= toMinutes(end); t += step) slots.push(toHHmm(t));
  return slots;
};

// Current wall-clock date/time in the configured time zone
const nowInTz = (tz = "Asia/Jakarta") => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type).value;
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
};

// Convert a calendar date string "YYYY-MM-DD" to UTC midnight Date
const parseDateUTC = (dateStr) => new Date(`${dateStr}T00:00:00.000Z`);

// Format a Date or "YYYY-MM-DD" string safely as "YYYY-MM-DD"
const formatDateStr = (val) => {
  if (!val) return "";
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? "" : val.toISOString().slice(0, 10);
  if (typeof val === "string") {
    if (DATE_RE.test(val)) return val;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
  }
  return "";
};

// Compute timezone offset in ms for an instant in a given IANA time zone
const getTzOffsetMs = (utcGuessMs, tz = "Asia/Jakarta") => {
  const d = new Date(utcGuessMs);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - utcGuessMs;
};

// Build exact UTC Date instants for slotStart and slotEnd given wall-clock date/time in tz
const buildSlotBounds = (dateStr, timeStr, slotMinutes = 30, tz = "Asia/Jakarta") => {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const wallUtc = Date.UTC(y, m - 1, d, hh, mm, 0);
  const offset = getTzOffsetMs(wallUtc, tz);
  const slotStart = new Date(wallUtc - offset);
  const slotEnd = new Date(slotStart.getTime() + slotMinutes * 60 * 1000);
  return { slotStart, slotEnd };
};

const isPast = (date, time, tz = "Asia/Jakarta") => {
  const now = nowInTz(tz);
  return date < now.date || (date === now.date && time <= now.time);
};

const validTimings = (t) =>
  Boolean(t) && isValidTime(t.start) && isValidTime(t.end) && toMinutes(t.start) < toMinutes(t.end);

module.exports = {
  isValidDate,
  isValidTime,
  buildSlots,
  nowInTz,
  isPast,
  validTimings,
  parseDateUTC,
  formatDateStr,
  buildSlotBounds,
  toHHmm,
  toMinutes,
};
