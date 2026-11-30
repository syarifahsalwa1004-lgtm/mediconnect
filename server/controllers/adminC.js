const User = require("../schemas/userModel");
const Doctor = require("../schemas/docModel");
const Appointment = require("../schemas/appointmentModel");
const { isId, fail, ok, asyncHandler } = require("../utils/http");
const { formatDateStr, nowInTz, parseDateUTC } = require("../utils/slots");
const { notify } = require("../utils/notify");
const { sendStatusEmail } = require("../utils/mailer");
const { serializeAppointment } = require("./userC");

const tz = () => process.env.APP_TIMEZONE || "Asia/Jakarta";

const getStats = asyncHandler(async (req, res) => {
  const todayStr = nowInTz(tz()).date;
  const endDate = parseDateUTC(todayStr);
  const startDate = new Date(endDate.getTime() - 29 * 24 * 60 * 60 * 1000);

  const [users, approvedDoctors, pendingDoctors, rejectedDoctors, appointments, byStatus, perDayRaw, topSpecRaw] =
    await Promise.all([
      User.countDocuments({ type: "user", isdoctor: false }),
      Doctor.countDocuments({ status: "approved" }),
      Doctor.countDocuments({ status: "pending" }),
      Doctor.countDocuments({ status: "rejected" }),
      Appointment.countDocuments(),
      Appointment.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Appointment.aggregate([
        { $match: { date: { $gte: startDate, $lte: endDate } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Appointment.aggregate([
        { $group: { _id: "$doctorInfo.specialization", count: { $sum: 1 } } },
        { $match: { _id: { $ne: null, $ne: "" } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
    ]);

  const appointmentsByStatus = Object.fromEntries(byStatus.map((s) => [s._id, s.count]));
  const perDayMap = Object.fromEntries(perDayRaw.map((d) => [d._id, d.count]));

  // Zero-fill 30 days
  const appointmentsPerDay = [];
  for (let i = 0; i < 30; i += 1) {
    const d = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
    const key = formatDateStr(d);
    appointmentsPerDay.push({ date: key, label: key.slice(5), count: perDayMap[key] || 0 });
  }

  const topSpecializations = topSpecRaw.map((s) => ({
    specialization: s._id,
    count: s.count,
  }));

  return ok(res, "Statistik platform", {
    users,
    approvedDoctors,
    pendingDoctors,
    rejectedDoctors,
    totalDoctors: approvedDoctors + pendingDoctors + rejectedDoctors,
    appointments,
    appointmentsByStatus,
    appointmentsPerDay,
    topSpecializations,
  });
});

const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select("-notification -seennotification").sort({ createdAt: -1 }).lean();
  return ok(res, "Daftar pengguna", users);
});

const getAllDoctors = asyncHandler(async (req, res) => {
  const doctors = await Doctor.find().sort({ createdAt: -1 }).lean();
  return ok(res, "Daftar dokter", doctors);
});

// PATCH /doctors/:id/status  { status: "approved" | "rejected" }
const setDoctorStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!isId(id)) return fail(res, 400, "ID dokter tidak valid");

  const doctor = await Doctor.findById(id);
  if (!doctor) return fail(res, 404, "Dokter tidak ditemukan");

  doctor.status = status;
  if (status === "approved") {
    doctor.verifiedBy = req.user._id;
    doctor.verifiedAt = new Date();
  } else {
    doctor.verifiedBy = null;
    doctor.verifiedAt = null;
  }
  await doctor.save();
  await User.updateOne({ _id: doctor.userId }, { isdoctor: status === "approved" });

  const label = status === "approved" ? "disetujui" : "ditolak";
  await notify(
    doctor.userId,
    `doctor-account-${status}`,
    `Akun dokter Anda telah ${label} oleh admin`,
    status === "approved" ? "/doctor/appointments" : "/user/apply-doctor"
  );
  await sendStatusEmail({
    to: doctor.email,
    subject: `[MediConnect] Status Verifikasi Dokter: ${label}`,
    text: `Halo Dr. ${doctor.fullName}, pengajuan akun dokter Anda di MediConnect telah ${label}.`,
  });

  return ok(res, `Dokter berhasil ${label}`, doctor);
});

const getAllAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find().sort({ date: -1, time: -1 }).lean();
  return ok(res, "Daftar semua janji temu", appointments.map(serializeAppointment));
});

module.exports = { getStats, getAllUsers, getAllDoctors, setDoctorStatus, getAllAppointments };
