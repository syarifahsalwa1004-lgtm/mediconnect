const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");

const User = require("../schemas/userModel");
const Doctor = require("../schemas/docModel");
const Appointment = require("../schemas/appointmentModel");
const { UPLOAD_DIR } = require("../middlewares/upload");
const { applyDoctorSchema } = require("../middlewares/validate");
const { str, escapeRegex, isId, fail, ok, asyncHandler, runInTransaction } = require("../utils/http");
const {
  buildSlots,
  buildSlotBounds,
  formatDateStr,
  isPast,
  isValidDate,
  isValidTime,
  nowInTz,
  parseDateUTC,
  validTimings,
} = require("../utils/slots");
const { notify, notifyAdmins } = require("../utils/notify");
const { sendStatusEmail } = require("../utils/mailer");

const ACTIVE = ["pending", "approved"];
const BLOCKING = ["pending", "approved", "completed"];
const tz = () => process.env.APP_TIMEZONE || "Asia/Jakarta";

const serializeAppointment = (a) => {
  if (!a) return a;
  const obj = typeof a.toObject === "function" ? a.toObject() : { ...a };
  return {
    ...obj,
    dateStr: formatDateStr(obj.date),
    complaint: obj.complaint || obj.reason || "",
    reason: obj.reason || obj.complaint || "",
  };
};

/* ------------------------------ Auth ------------------------------ */

const register = asyncHandler(async (req, res) => {
  const { fullName, email, phone, password } = req.body;

  if (await User.findOne({ email })) return fail(res, 409, "Email sudah terdaftar");

  const hashed = await bcrypt.hash(password, 10);
  // Public registration always creates a patient. Admins are created only via `npm run seed`.
  await User.create({ fullName, email, phone, password: hashed, type: "user", isdoctor: false });
  return ok(res, "Registrasi berhasil. Silakan masuk.", null, 201);
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return fail(res, 401, "Email atau kata sandi salah");
  }

  const token = jwt.sign({ id: user._id }, process.env.JWT_KEY, { expiresIn: "1d" });
  const userData = user.toObject();
  delete userData.password;
  return res.json({ success: true, message: "Berhasil masuk", data: userData, token, userData });
});

const me = asyncHandler(async (req, res) => ok(res, "Data pengguna", req.user));

/* --------------------------- Apply as doctor --------------------------- */

const getMyApplication = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ userId: req.user._id });
  return ok(res, "Pengajuan dokter", doctor);
});

const applyDoctor = asyncHandler(async (req, res) => {
  const removeUpload = () => {
    if (req.file) fs.unlink(path.join(UPLOAD_DIR, req.file.filename), () => {});
  };

  if (req.user.type === "admin") {
    removeUpload();
    return fail(res, 403, "Admin tidak dapat mendaftar sebagai dokter");
  }

  // Support both JSON and multipart/form-data payloads
  let timings = req.body.timings;
  if (typeof timings === "string") {
    try {
      timings = JSON.parse(timings);
    } catch {
      timings = null;
    }
  }
  if (!timings && (req.body.start || req.body.end)) {
    timings = { start: req.body.start, end: req.body.end };
  }

  const parsed = applyDoctorSchema.safeParse({ ...req.body, timings });
  if (!parsed.success) {
    removeUpload();
    return fail(res, 400, parsed.error.issues[0]?.message || "Data pengajuan dokter tidak valid");
  }

  const data = parsed.data;
  if (!data.city) data.city = data.address;
  if (!validTimings(data.timings)) {
    removeUpload();
    return fail(res, 400, "Jam praktik tidak valid (jam mulai harus sebelum jam selesai)");
  }

  let doctor = await Doctor.findOne({ userId: req.user._id });
  if (doctor && doctor.status !== "rejected") {
    removeUpload();
    return fail(
      res,
      409,
      doctor.status === "approved" ? "Anda sudah terdaftar sebagai dokter" : "Pengajuan Anda sedang menunggu verifikasi"
    );
  }

  const licensePayload = req.file
    ? {
        licenseFile: {
          originalName: req.file.originalname,
          filename: req.file.filename,
          mimetype: req.file.mimetype,
          size: req.file.size,
        },
      }
    : {};

  if (doctor) {
    Object.assign(doctor, data, licensePayload, { status: "pending", verifiedBy: null, verifiedAt: null });
    if (req.file) doctor.licenseFileUrl = `/api/doctor/${doctor._id}/license`;
    await doctor.save();
  } else {
    doctor = await Doctor.create({ ...data, ...licensePayload, userId: req.user._id });
    if (req.file) {
      doctor.licenseFileUrl = `/api/doctor/${doctor._id}/license`;
      await doctor.save();
    }
  }

  await notifyAdmins(
    "apply-doctor-request",
    `Dr. ${data.fullName} mengajukan verifikasi akun dokter (${data.specialization})`,
    "/admin/doctors"
  );
  return ok(res, "Pengajuan dokter berhasil dikirim", doctor, 201);
});

/* ------------------------ Browse doctors / slots ------------------------ */

async function attachFreeSlots(doctors, targetDate, todayDate) {
  if (!doctors.length) return doctors;
  const doctorIds = doctors.map((d) => d._id);

  const datesToQuery = [parseDateUTC(todayDate)];
  if (targetDate && targetDate !== todayDate) datesToQuery.push(parseDateUTC(targetDate));

  const booked = await Appointment.find({
    doctorId: { $in: doctorIds },
    date: { $in: datesToQuery },
    status: { $in: BLOCKING },
  })
    .select("doctorId date time")
    .lean();

  return doctors.map((d) => {
    const start = d.timings?.start || "09:00";
    const end = d.timings?.end || "17:00";
    const step = d.slotMinutes || 30;
    const allSlots = buildSlots(start, end, step);

    const takenToday = new Set(
      booked
        .filter((a) => String(a.doctorId) === String(d._id) && formatDateStr(a.date) === todayDate)
        .map((a) => a.time)
    );
    const freeSlotsToday = allSlots.filter((t) => !takenToday.has(t) && !isPast(todayDate, t, tz())).length;

    let freeSlots;
    if (targetDate) {
      const takenOnDate = new Set(
        booked
          .filter((a) => String(a.doctorId) === String(d._id) && formatDateStr(a.date) === targetDate)
          .map((a) => a.time)
      );
      freeSlots = allSlots.filter((t) => !takenOnDate.has(t) && !isPast(targetDate, t, tz())).length;
    }

    return {
      ...d,
      city: d.city || d.address,
      freeSlotsToday,
      ...(freeSlots !== undefined ? { freeSlots } : {}),
    };
  });
}

// Legacy endpoint kept for backward compatibility
const getDoctors = asyncHandler(async (req, res) => {
  const q = str(req.query.q);
  const specialization = str(req.query.specialization);
  const location = str(req.query.location || req.query.city);
  const date = isValidDate(req.query.date) ? req.query.date : "";

  const filter = { status: "approved" };
  if (specialization) filter.specialization = new RegExp(escapeRegex(specialization), "i");
  if (location) {
    const rxLoc = new RegExp(escapeRegex(location), "i");
    filter.$or = [{ city: rxLoc }, { address: rxLoc }];
  }
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$and = [{ $or: [{ fullName: rx }, { specialization: rx }, { city: rx }] }];
  }

  let doctors = await Doctor.find(filter).select("-userId").sort({ fullName: 1 }).lean();
  doctors = await attachFreeSlots(doctors, date, nowInTz(tz()).date);
  if (date && req.query.availableOnly === "true") {
    doctors = doctors.filter((d) => (d.freeSlots || 0) > 0);
  }

  return ok(res, "Daftar dokter terverifikasi", doctors);
});

// New paginated, filterable, sortable endpoint: GET /api/user/getalldoctorsu
const getAllDoctorsU = asyncHandler(async (req, res) => {
  const search = str(req.query.search || req.query.q);
  const specialization = str(req.query.specialization);
  const city = str(req.query.city || req.query.location);
  const date = isValidDate(req.query.date) ? req.query.date : "";
  const sort = str(req.query.sort);
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 9));

  const filter = { status: "approved" };
  if (specialization) filter.specialization = new RegExp(`^${escapeRegex(specialization)}$`, "i");
  if (city) {
    const rxCity = new RegExp(escapeRegex(city), "i");
    filter.$or = [{ city: rxCity }, { address: rxCity }];
  }
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$and = [{ $or: [{ fullName: rx }, { specialization: rx }, { city: rx }, { bio: rx }] }];
  }

  let sortObj = { ratingAvg: -1, fullName: 1 };
  if (sort === "fees") sortObj = { fees: 1, ratingAvg: -1 };
  else if (sort === "fees_desc") sortObj = { fees: -1, ratingAvg: -1 };
  else if (sort === "rating") sortObj = { ratingAvg: -1, ratingCount: -1 };

  const [allMatched, specializations, cities] = await Promise.all([
    Doctor.find(filter).select("-userId").sort(sortObj).lean(),
    Doctor.distinct("specialization", { status: "approved" }),
    Doctor.distinct("city", { status: "approved", city: { $ne: "" } }),
  ]);

  let enriched = await attachFreeSlots(allMatched, date, nowInTz(tz()).date);
  if (date && req.query.availableOnly === "true") {
    enriched = enriched.filter((d) => (d.freeSlots || 0) > 0);
  }

  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const doctors = enriched.slice((safePage - 1) * limit, safePage * limit);

  return ok(res, "Daftar dokter berhasil dimuat", {
    doctors,
    pagination: { total, page: safePage, limit, totalPages },
    specializations: specializations.sort(),
    cities: cities.sort(),
  });
});

const computeDoctorSlots = async (doctorId, date) => {
  if (!isId(doctorId)) return { error: { status: 400, message: "Dokter tidak valid" } };
  if (!isValidDate(date)) return { error: { status: 400, message: "Tanggal tidak valid" } };

  const doctor = await Doctor.findOne({ _id: doctorId, status: "approved" });
  if (!doctor) return { error: { status: 404, message: "Dokter tidak ditemukan" } };

  const dayStart = parseDateUTC(date);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  const taken = await Appointment.distinct("time", {
    doctorId: doctor._id,
    date: { $gte: dayStart, $lt: dayEnd },
    status: { $in: BLOCKING },
  });

  const step = doctor.slotMinutes || 30;
  const slots = buildSlots(doctor.timings.start, doctor.timings.end, step).map((time) => {
    const booked = taken.includes(time);
    const past = isPast(date, time, tz());
    const bounds = buildSlotBounds(date, time, step, tz());
    return {
      time,
      slotStart: bounds.slotStart,
      slotEnd: bounds.slotEnd,
      booked,
      past,
      available: !booked && !past,
    };
  });

  return { doctor, slots };
};

const getSlots = asyncHandler(async (req, res) => {
  const { doctorId, date } = req.query;
  const result = await computeDoctorSlots(doctorId, date);
  if (result.error) return fail(res, result.error.status, result.error.message);
  return ok(res, "Slot tersedia", result.slots);
});

/* ---------------------------- Appointments ---------------------------- */

// Shared validation for booking and rescheduling
const checkSlot = async (doctor, date, time, ignoreAppointmentId, session = null) => {
  if (!isValidDate(date) || !isValidTime(time)) return { status: 400, message: "Tanggal atau waktu tidak valid" };
  const step = doctor.slotMinutes || 30;
  const valid = buildSlots(doctor.timings.start, doctor.timings.end, step);
  if (!valid.includes(time)) {
    return {
      status: 400,
      message: `Pilih jam dalam jadwal praktik dokter (${doctor.timings.start} - ${doctor.timings.end})`,
    };
  }
  if (isPast(date, time, tz())) return { status: 400, message: "Tidak dapat memilih waktu yang sudah lewat" };

  const bounds = buildSlotBounds(date, time, step, tz());
  const filter = { doctorId: doctor._id, slotStart: bounds.slotStart, status: { $in: BLOCKING } };
  if (ignoreAppointmentId) filter._id = { $ne: ignoreAppointmentId };

  const query = Appointment.exists(filter);
  if (session) query.session(session);
  if (await query) return { status: 409, message: "Slot waktu tersebut sudah dipesan" };

  return { bounds };
};

const bookAppointment = asyncHandler(async (req, res) => {
  const removeUpload = () => {
    if (req.file) fs.unlink(path.join(UPLOAD_DIR, req.file.filename), () => {});
  };
  const reject = (status, message) => {
    removeUpload();
    return fail(res, status, message);
  };

  try {
    const doctorId = str(req.body.doctorId);
    const date = str(req.body.date);
    const time = str(req.body.time);
    const complaint = str(req.body.complaint || req.body.reason).slice(0, 500);

    if (!isId(doctorId)) return reject(400, "Dokter tidak valid");
    const doctor = await Doctor.findOne({ _id: doctorId, status: "approved" });
    if (!doctor) return reject(404, "Dokter tidak ditemukan");
    if (String(doctor.userId) === String(req.user._id)) return reject(400, "Anda tidak dapat memesan jadwal sendiri");

    const docMeta = req.file
      ? {
          originalName: req.file.originalname,
          filename: req.file.filename,
          mimetype: req.file.mimetype,
          size: req.file.size,
        }
      : undefined;

    const created = await runInTransaction(async (session) => {
      const check = await checkSlot(doctor, date, time, null, session);
      if (check.status) {
        const err = new Error(check.message);
        err.status = check.status;
        throw err;
      }

      const payload = {
        userId: req.user._id,
        doctorId: doctor._id,
        userInfo: { fullName: req.user.fullName, email: req.user.email, phone: req.user.phone },
        doctorInfo: {
          fullName: doctor.fullName,
          specialization: doctor.specialization,
          specialtyIcon: doctor.specialtyIcon || "stethoscope",
          phone: doctor.phone,
          address: doctor.address,
          city: doctor.city || doctor.address,
          fees: doctor.fees,
        },
        date: parseDateUTC(date),
        time,
        slotStart: check.bounds.slotStart,
        slotEnd: check.bounds.slotEnd,
        complaint,
        reason: complaint,
        document: docMeta,
      };

      const [appointment] = await Appointment.create([payload], session ? { session } : {});

      if (docMeta) {
        await User.updateOne(
          { _id: req.user._id },
          { $push: { documents: { ...docMeta, appointmentId: appointment._id, uploadedAt: new Date() } } },
          session ? { session } : {}
        );
      }

      return appointment;
    });

    await notify(
      doctor.userId,
      "new-appointment-request",
      `Permintaan janji temu baru dari ${req.user.fullName} pada ${date} pukul ${time}`,
      "/doctor/appointments"
    );
    await sendStatusEmail({
      to: doctor.email,
      subject: `[MediConnect] Permintaan Janji Temu Baru (${date} ${time})`,
      text: `Halo Dr. ${doctor.fullName}, pasien ${req.user.fullName} mengajukan janji temu pada ${date} pukul ${time}.`,
    });

    return ok(
      res,
      "Permintaan janji temu terkirim. Menunggu konfirmasi dokter.",
      serializeAppointment(created),
      201
    );
  } catch (err) {
    removeUpload();
    if (err.code === 11000) return fail(res, 409, "Slot waktu tersebut sudah dipesan");
    throw err;
  }
});

const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ userId: req.user._id }).sort({ slotStart: -1, date: -1 }).lean();
  return ok(res, "Daftar janji temu Anda", appointments.map(serializeAppointment));
});

const findOwnAppointment = async (req, res) => {
  if (!isId(req.params.id)) {
    fail(res, 400, "ID janji temu tidak valid");
    return null;
  }
  const appointment = await Appointment.findOne({ _id: req.params.id, userId: req.user._id });
  if (!appointment) {
    fail(res, 404, "Janji temu tidak ditemukan");
    return null;
  }
  if (!ACTIVE.includes(appointment.status)) {
    fail(res, 400, `Janji temu berstatus ${appointment.status} tidak dapat diubah lagi`);
    return null;
  }
  return appointment;
};

const cancelAppointment = asyncHandler(async (req, res) => {
  const appointment = await findOwnAppointment(req, res);
  if (!appointment) return;

  appointment.status = "cancelled";
  await appointment.save();

  const dateStr = formatDateStr(appointment.date);
  const doctor = await Doctor.findById(appointment.doctorId);
  if (doctor) {
    await notify(
      doctor.userId,
      "appointment-cancelled",
      `${req.user.fullName} membatalkan janji temu pada ${dateStr} pukul ${appointment.time}`,
      "/doctor/appointments"
    );
    await sendStatusEmail({
      to: doctor.email,
      subject: `[MediConnect] Janji Temu Dibatalkan (${dateStr} ${appointment.time})`,
      text: `Pasien ${req.user.fullName} membatalkan janji temu pada ${dateStr} pukul ${appointment.time}.`,
    });
  }
  return ok(res, "Janji temu dibatalkan", serializeAppointment(appointment));
});

const rescheduleAppointment = asyncHandler(async (req, res) => {
  const appointment = await findOwnAppointment(req, res);
  if (!appointment) return;

  const doctor = await Doctor.findOne({ _id: appointment.doctorId, status: "approved" });
  if (!doctor) return fail(res, 404, "Dokter sudah tidak tersedia");

  const { date, time } = req.body;

  try {
    const updated = await runInTransaction(async (session) => {
      const check = await checkSlot(doctor, date, time, appointment._id, session);
      if (check.status) {
        const err = new Error(check.message);
        err.status = check.status;
        throw err;
      }

      appointment.date = parseDateUTC(date);
      appointment.time = time;
      appointment.slotStart = check.bounds.slotStart;
      appointment.slotEnd = check.bounds.slotEnd;
      appointment.status = "pending";
      await appointment.save(session ? { session } : {});
      return appointment;
    });

    await notify(
      doctor.userId,
      "appointment-rescheduled",
      `${req.user.fullName} menjadwalkan ulang janji temu ke ${date} pukul ${time}`,
      "/doctor/appointments"
    );
    await sendStatusEmail({
      to: doctor.email,
      subject: `[MediConnect] Jadwal Ulang Janji Temu (${date} ${time})`,
      text: `Pasien ${req.user.fullName} menjadwalkan ulang janji temu ke ${date} pukul ${time}.`,
    });

    return ok(res, "Janji temu dijadwalkan ulang. Menunggu konfirmasi dokter.", serializeAppointment(updated));
  } catch (err) {
    if (err.code === 11000) return fail(res, 409, "Slot waktu tersebut sudah dipesan");
    throw err;
  }
});

const submitReview = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) return fail(res, 400, "ID janji temu tidak valid");

  const appointment = await Appointment.findOne({ _id: req.params.id, userId: req.user._id });
  if (!appointment) return fail(res, 404, "Janji temu tidak ditemukan");
  if (appointment.status !== "completed") {
    return fail(res, 400, "Ulasan hanya dapat diberikan setelah janji temu selesai");
  }

  const { rating, comment } = req.body;
  appointment.review = { rating, comment, createdAt: new Date() };
  await appointment.save();

  const stats = await Appointment.aggregate([
    { $match: { doctorId: appointment.doctorId, status: "completed", "review.rating": { $gte: 1 } } },
    { $group: { _id: "$doctorId", avg: { $avg: "$review.rating" }, count: { $sum: 1 } } },
  ]);

  if (stats[0]) {
    await Doctor.updateOne(
      { _id: appointment.doctorId },
      { ratingAvg: Number(stats[0].avg.toFixed(2)), ratingCount: stats[0].count }
    );
  }

  const doctor = await Doctor.findById(appointment.doctorId);
  if (doctor) {
    await notify(
      doctor.userId,
      "appointment-review",
      `${req.user.fullName} memberi ulasan bintang ${rating} untuk kunjungan ${formatDateStr(appointment.date)}`,
      "/doctor/appointments"
    );
  }

  return ok(res, "Terima kasih atas ulasan Anda", serializeAppointment(appointment));
});

// Protected document download: patient owner, assigned doctor, or admin
const downloadDocument = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) return fail(res, 400, "ID janji temu tidak valid");
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment || !appointment.document || !appointment.document.filename) {
    return fail(res, 404, "Dokumen tidak ditemukan");
  }

  let allowed = String(appointment.userId) === String(req.user._id) || req.user.type === "admin";
  if (!allowed && req.user.isdoctor) {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    allowed = Boolean(doctor) && String(doctor._id) === String(appointment.doctorId);
  }
  if (!allowed) return fail(res, 403, "Anda tidak memiliki akses ke dokumen ini");

  const file = path.join(UPLOAD_DIR, path.basename(appointment.document.filename));
  if (!fs.existsSync(file)) return fail(res, 404, "File tidak ditemukan di server");
  return res.download(file, appointment.document.originalName || "dokumen");
});

const getMyDocuments = asyncHandler(async (req, res) => {
  const appts = await Appointment.find({
    userId: req.user._id,
    "document.filename": { $exists: true, $ne: "" },
  })
    .sort({ date: -1 })
    .lean();

  const docs = appts.map((a) => ({
    _id: a._id,
    appointmentId: a._id,
    originalName: a.document.originalName,
    mimetype: a.document.mimetype,
    size: a.document.size,
    doctorName: a.doctorInfo?.fullName || "",
    specialization: a.doctorInfo?.specialization || "",
    date: a.date,
    dateStr: formatDateStr(a.date),
    time: a.time,
    uploadedAt: a.createdAt,
  }));

  return ok(res, "Daftar dokumen medis", docs);
});

/* ---------------------------- Notifications ---------------------------- */

const markAllRead = asyncHandler(async (req, res) => {
  req.user.seennotification.push(...req.user.notification);
  req.user.notification = [];
  await req.user.save();
  return ok(res, "Semua notifikasi ditandai telah dibaca", req.user);
});

const deleteReadNotifications = asyncHandler(async (req, res) => {
  req.user.seennotification = [];
  await req.user.save();
  return ok(res, "Notifikasi yang sudah dibaca dihapus", req.user);
});

module.exports = {
  register,
  login,
  me,
  getMyApplication,
  applyDoctor,
  getDoctors,
  getAllDoctorsU,
  getSlots,
  computeDoctorSlots,
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  rescheduleAppointment,
  submitReview,
  downloadDocument,
  getMyDocuments,
  markAllRead,
  deleteReadNotifications,
  serializeAppointment,
};
