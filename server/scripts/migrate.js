// Idempotent migration script to upgrade legacy Doctor & Appointment documents
// to the expanded MediConnect schema (Date, slotStart/End, complaint, visitNote, numeric experience).
require("dotenv").config();
const mongoose = require("mongoose");
const connectToDB = require("../config/connectToDB");
const Doctor = require("../schemas/docModel");
const Appointment = require("../schemas/appointmentModel");
const { buildSlotBounds, formatDateStr, isValidDate, isValidTime, parseDateUTC } = require("../utils/slots");

const TZ = process.env.APP_TIMEZONE || "Asia/Jakarta";

const ICON_BY_SPEC = {
  "Penyakit Dalam": "heart-pulse",
  "Anak": "baby",
  "Kandungan": "heart-handshake",
  "Jantung": "activity",
  "THT": "ear",
  "ENT": "ear",
  "Ortopedi": "bone",
  "Orthopedic": "bone",
  "Dokter Umum": "stethoscope",
  "Family Physician": "stethoscope",
  "Kulit & Kelamin": "sparkles",
  "Mata": "eye",
  "Saraf": "brain",
  "Gigi": "smile",
};

function parseExp(val) {
  if (typeof val === "number" && Number.isFinite(val)) return Math.max(0, Math.floor(val));
  if (typeof val === "string") {
    const m = val.match(/\d+/);
    if (m) return Math.max(0, parseInt(m[0], 10));
  }
  return 0;
}

async function migrate() {
  await connectToDB();

  const rawDoctors = await mongoose.connection.db.collection("doctors").find({}).toArray();
  let updatedDoctors = 0;

  for (const doc of rawDoctors) {
    const exp = parseExp(doc.experience);
    const city = doc.city || doc.address || "Jakarta";
    const specialtyIcon = doc.specialtyIcon || ICON_BY_SPEC[doc.specialization] || "stethoscope";
    const licenseNumber = doc.licenseNumber || `STR-${String(doc._id).slice(-8).toUpperCase()}`;

    await mongoose.connection.db.collection("doctors").updateOne(
      { _id: doc._id },
      {
        $set: {
          experience: exp,
          city,
          specialtyIcon,
          licenseNumber,
          ratingAvg: typeof doc.ratingAvg === "number" ? doc.ratingAvg : 0,
          ratingCount: typeof doc.ratingCount === "number" ? doc.ratingCount : 0,
        },
      }
    );
    updatedDoctors += 1;
  }

  const doctorMap = new Map(rawDoctors.map((d) => [String(d._id), d]));
  const rawAppts = await mongoose.connection.db.collection("appointments").find({}).toArray();
  let updatedAppts = 0;

  for (const appt of rawAppts) {
    const dateStr = formatDateStr(appt.date) || "2026-11-27";
    const timeStr = isValidTime(appt.time) ? appt.time : "09:00";
    const doc = doctorMap.get(String(appt.doctorId));
    const slotMinutes = doc?.slotMinutes || 30;
    const validDate = isValidDate(dateStr) ? dateStr : "2026-11-27";
    const bounds = buildSlotBounds(validDate, timeStr, slotMinutes, TZ);

    const complaint = appt.complaint || appt.reason || "";
    const visitNote =
      appt.visitNote ||
      (appt.notes
        ? { diagnosis: "", prescription: "", advice: appt.notes, followUpDate: null }
        : undefined);

    const setFields = {
      date: parseDateUTC(validDate),
      time: timeStr,
      slotStart: appt.slotStart ? new Date(appt.slotStart) : bounds.slotStart,
      slotEnd: appt.slotEnd ? new Date(appt.slotEnd) : bounds.slotEnd,
      complaint,
      reason: appt.reason || complaint,
    };
    if (visitNote) setFields.visitNote = visitNote;

    await mongoose.connection.db.collection("appointments").updateOne({ _id: appt._id }, { $set: setFields });
    updatedAppts += 1;
  }

  // Recompute doctor rating averages from completed reviewed appointments
  const ratingStats = await Appointment.aggregate([
    { $match: { status: "completed", "review.rating": { $gte: 1 } } },
    { $group: { _id: "$doctorId", avg: { $avg: "$review.rating" }, count: { $sum: 1 } } },
  ]);
  for (const s of ratingStats) {
    await Doctor.updateOne(
      { _id: s._id },
      { ratingAvg: Number(s.avg.toFixed(2)), ratingCount: s.count }
    );
  }

  // Ensure indexes match updated schemas
  await Doctor.syncIndexes();
  await Appointment.syncIndexes();

  console.log(`Migration complete: ${updatedDoctors} doctors, ${updatedAppts} appointments processed.`);
  await mongoose.disconnect();
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
