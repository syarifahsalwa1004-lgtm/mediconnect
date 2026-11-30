const fs = require("fs");
const path = require("path");
const Appointment = require("../schemas/appointmentModel");
const Doctor = require("../schemas/docModel");
const { UPLOAD_DIR } = require("../middlewares/upload");
const { str, isId, fail, ok, asyncHandler } = require("../utils/http");
const { formatDateStr, nowInTz, parseDateUTC, validTimings } = require("../utils/slots");
const { notify } = require("../utils/notify");
const { sendStatusEmail } = require("../utils/mailer");
const { computeDoctorSlots, serializeAppointment } = require("./userC");

const tz = () => process.env.APP_TIMEZONE || "Asia/Jakarta";

const getProfile = asyncHandler(async (req, res) => ok(res, "Profil dokter", req.doctor));

// Whitelisted fields only: prevents mass assignment & self-approval
const updateProfile = asyncHandler(async (req, res) => {
  const b = req.body;
  const doctor = req.doctor;

  if (b.phone !== undefined) doctor.phone = str(b.phone) || doctor.phone;
  if (b.address !== undefined) doctor.address = str(b.address) || doctor.address;
  if (b.city !== undefined) doctor.city = str(b.city) || doctor.city;
  if (b.specialization !== undefined) doctor.specialization = str(b.specialization) || doctor.specialization;
  if (b.specialtyIcon !== undefined) doctor.specialtyIcon = str(b.specialtyIcon) || doctor.specialtyIcon;
  if (b.bio !== undefined) doctor.bio = str(b.bio);
  if (b.licenseNumber !== undefined) doctor.licenseNumber = str(b.licenseNumber);
  if (b.experience !== undefined) doctor.experience = Number(b.experience);
  if (b.fees !== undefined) doctor.fees = Number(b.fees);
  if (b.slotMinutes !== undefined) doctor.slotMinutes = Number(b.slotMinutes);
  if (b.timings !== undefined) {
    const timings = { start: str(b.timings.start), end: str(b.timings.end) };
    if (!validTimings(timings)) {
      return fail(res, 400, "Jam praktik tidak valid (jam mulai harus sebelum jam selesai)");
    }
    doctor.timings = timings;
  }

  await doctor.save();
  return ok(res, "Profil berhasil diperbarui", doctor);
});

const getSlotsByDoctorId = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { date } = req.query;
  const result = await computeDoctorSlots(id, date);
  if (result.error) return fail(res, result.error.status, result.error.message);
  return ok(res, "Slot dokter", result.slots);
});

// Protected doctor license preview/download (only doctor owner or admin)
const downloadLicense = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) return fail(res, 400, "ID dokter tidak valid");

  const doctor = await Doctor.findById(id);
  if (!doctor || !doctor.licenseFile?.filename) {
    return fail(res, 404, "File lisensi tidak ditemukan");
  }

  const allowed =
    req.user.type === "admin" || String(doctor.userId) === String(req.user._id);
  if (!allowed) return fail(res, 403, "Anda tidak memiliki akses ke file lisensi ini");

  const file = path.join(UPLOAD_DIR, path.basename(doctor.licenseFile.filename));
  if (!fs.existsSync(file)) return fail(res, 404, "File lisensi tidak ditemukan di server");

  res.setHeader("Content-Type", doctor.licenseFile.mimetype || "application/octet-stream");
  res.setHeader(
    "Content-Disposition",
    `inline; filename="${encodeURIComponent(doctor.licenseFile.originalName || "lisensi")}"`
  );
  return res.sendFile(file);
});

const getDashboard = asyncHandler(async (req, res) => {
  const todayStr = nowInTz(tz()).date;
  const todayStart = parseDateUTC(todayStr);
  const weekEnd = new Date(todayStart.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [todayAppts, pendingQueue, weekAppts] = await Promise.all([
    Appointment.find({ doctorId: req.doctor._id, date: todayStart }).sort({ time: 1 }).lean(),
    Appointment.find({ doctorId: req.doctor._id, status: "pending" }).sort({ date: 1, time: 1 }).lean(),
    Appointment.find({
      doctorId: req.doctor._id,
      date: { $gte: todayStart, $lt: weekEnd },
      status: { $in: ["pending", "approved", "completed"] },
    })
      .sort({ date: 1, time: 1 })
      .lean(),
  ]);

  const summary = {
    todayDate: todayStr,
    todayTotal: todayAppts.length,
    todayApproved: todayAppts.filter((a) => a.status === "approved").length,
    todayCompleted: todayAppts.filter((a) => a.status === "completed").length,
    pendingTotal: pendingQueue.length,
  };

  return ok(res, "Ringkasan dokter", {
    summary,
    todayAppointments: todayAppts.map(serializeAppointment),
    pendingQueue: pendingQueue.map(serializeAppointment),
    weeklyAppointments: weekAppts.map(serializeAppointment),
  });
});

const getAppointments = asyncHandler(async (req, res) => {
  const filter = { doctorId: req.doctor._id };
  const status = str(req.query.status);
  if (status) filter.status = status;
  const appointments = await Appointment.find(filter).sort({ date: 1, time: 1 }).lean();
  return ok(res, "Daftar janji temu", appointments.map(serializeAppointment));
});

// pending -> approved | rejected ; approved -> completed | rejected
const TRANSITIONS = {
  pending: ["approved", "rejected"],
  approved: ["completed", "rejected"],
};

function buildVisitNote(bodyVisitNote, bodyNotes) {
  if (bodyVisitNote && typeof bodyVisitNote === "object") {
    const followUp = bodyVisitNote.followUpDate ? new Date(bodyVisitNote.followUpDate) : null;
    const validFollowUp = followUp && !Number.isNaN(followUp.getTime()) ? followUp : null;
    const visitNote = {
      diagnosis: str(bodyVisitNote.diagnosis).slice(0, 1000),
      prescription: str(bodyVisitNote.prescription).slice(0, 1000),
      advice: str(bodyVisitNote.advice).slice(0, 2000),
      followUpDate: validFollowUp,
    };
    const summaryText = [visitNote.diagnosis, visitNote.advice].filter(Boolean).join(" — ").slice(0, 2000);
    return { visitNote, notes: summaryText || str(bodyNotes).slice(0, 2000) };
  }
  const text = str(bodyNotes).slice(0, 2000);
  return {
    visitNote: text ? { diagnosis: "", prescription: "", advice: text, followUpDate: null } : undefined,
    notes: text,
  };
}

const handleStatus = asyncHandler(async (req, res) => {
  const appointmentId = req.params.id || req.body.appointmentId;
  const { status } = req.body;
  if (!isId(appointmentId)) return fail(res, 400, "ID janji temu tidak valid");

  const appointment = await Appointment.findOne({ _id: appointmentId, doctorId: req.doctor._id });
  if (!appointment) return fail(res, 404, "Janji temu tidak ditemukan");

  const allowed = TRANSITIONS[appointment.status] || [];
  if (!allowed.includes(status)) {
    return fail(res, 400, `Janji temu berstatus ${appointment.status} tidak dapat diubah menjadi ${status}`);
  }

  appointment.status = status;
  if (req.body.visitNote !== undefined || req.body.notes !== undefined) {
    const { visitNote, notes } = buildVisitNote(req.body.visitNote, req.body.notes);
    if (visitNote) appointment.visitNote = visitNote;
    appointment.notes = notes;
  }
  await appointment.save();

  const dateStr = formatDateStr(appointment.date);
  const labelMap = { approved: "disetujui", rejected: "ditolak", completed: "diselesaikan" };
  await notify(
    appointment.userId,
    `appointment-${status}`,
    `Janji temu Anda dengan Dr. ${req.doctor.fullName} pada ${dateStr} pukul ${appointment.time} telah ${labelMap[status]}`,
    "/user/appointments"
  );
  await sendStatusEmail({
    to: appointment.userInfo?.email,
    subject: `[MediConnect] Status Janji Temu: ${labelMap[status]}`,
    text: `Halo ${appointment.userInfo?.fullName || "Pasien"}, janji temu Anda dengan Dr. ${req.doctor.fullName} pada ${dateStr} pukul ${appointment.time} telah ${labelMap[status]}.`,
  });

  return ok(res, `Janji temu ${labelMap[status]}`, serializeAppointment(appointment));
});

// Add or edit structured visitNote after completion
const updateNotes = asyncHandler(async (req, res) => {
  const { appointmentId } = req.body;
  if (!isId(appointmentId)) return fail(res, 400, "ID janji temu tidak valid");

  const appointment = await Appointment.findOne({ _id: appointmentId, doctorId: req.doctor._id });
  if (!appointment) return fail(res, 404, "Janji temu tidak ditemukan");
  if (appointment.status !== "completed") {
    return fail(res, 400, "Catatan kunjungan hanya dapat diisi untuk janji temu yang sudah selesai");
  }

  const { visitNote, notes } = buildVisitNote(req.body.visitNote, req.body.notes);
  if (visitNote) appointment.visitNote = visitNote;
  appointment.notes = notes;
  await appointment.save();

  const dateStr = formatDateStr(appointment.date);
  await notify(
    appointment.userId,
    "visit-summary",
    `Dr. ${req.doctor.fullName} menambahkan catatan kunjungan untuk ${dateStr}`,
    "/user/appointments"
  );
  await sendStatusEmail({
    to: appointment.userInfo?.email,
    subject: `[MediConnect] Catatan Kunjungan Tersedia (${dateStr})`,
    text: `Halo ${appointment.userInfo?.fullName || "Pasien"}, Dr. ${req.doctor.fullName} telah memperbarui catatan kunjungan Anda untuk tanggal ${dateStr}.`,
  });

  return ok(res, "Catatan kunjungan berhasil disimpan", serializeAppointment(appointment));
});

module.exports = {
  getProfile,
  updateProfile,
  getSlotsByDoctorId,
  downloadLicense,
  getDashboard,
  getAppointments,
  handleStatus,
  updateNotes,
};
