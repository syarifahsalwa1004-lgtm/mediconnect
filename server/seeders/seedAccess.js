#!/usr/bin/env node
/**
 * seedAccess.js — Seeds admin, doctor, demo patient, and appointment data.
 *
 * Usage:
 *   node seeders/seedAccess.js          # upsert (idempotent)
 *   node seeders/seedAccess.js --reset  # delete demo data first, then recreate
 *
 * Refuses to run if NODE_ENV=production.
 */

require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectToDB = require("../config/connectToDB");
const User = require("../schemas/userModel");
const Doctor = require("../schemas/docModel");
const Appointment = require("../schemas/appointmentModel");

if (process.env.NODE_ENV === "production") {
  console.error("❌  Seed ditolak: NODE_ENV=production. Hanya untuk development.");
  process.exit(1);
}

const SALT = 10;
const RESET = process.argv.includes("--reset");

// ─── Helper ────────────────────────────────────────────────────────────
const hash = (pw) => bcrypt.hashSync(pw, SALT);

async function upsertUser(data) {
  const existing = await User.findOne({ email: data.email });
  if (existing) {
    Object.assign(existing, data);
    await existing.save();
    return existing;
  }
  return User.create(data);
}

// ─── ADMIN DATA ────────────────────────────────────────────────────────
const admins = [
  {
    fullName: "Admin Super",
    email: "admin@mediconnect.com",
    password: hash("Admin123!"),
    phone: "081200000001",
    type: "admin",
    adminLevel: "super",
    isdoctor: false,
  },
  {
    fullName: "Admin Verifikator",
    email: "verifikator@mediconnect.com",
    password: hash("Verif123!"),
    phone: "081200000002",
    type: "admin",
    adminLevel: "verifikator",
    isdoctor: false,
  },
  {
    fullName: "Admin Support",
    email: "support@mediconnect.com",
    password: hash("Support123!"),
    phone: "081200000003",
    type: "admin",
    adminLevel: "support",
    isdoctor: false,
  },
];

// ─── DOCTOR DATA ───────────────────────────────────────────────────────
const specialtyIcons = {
  Umum: "stethoscope",
  Anak: "baby",
  Jantung: "heart-pulse",
  Kulit: "sparkles",
  Gigi: "smile",
  Mata: "eye",
  Kandungan: "heart",
  Saraf: "brain",
  THT: "ear",
  "Penyakit Dalam": "activity",
  "Bedah Tulang": "bone",
  Psikiatri: "brain",
};

const doctorsData = [
  // 3 fixed demo doctors
  {
    email: "dokter@mediconnect.com",
    password: "Dokter123!",
    fullName: "dr. Ahmad Fauzi",
    phone: "081300000001",
    specialization: "Umum",
    city: "Jakarta",
    address: "Jl. Sudirman No. 10, Jakarta Selatan",
    experience: 10,
    fees: 150000,
    status: "approved",
    timings: { start: "08:00", end: "17:00" },
    bio: "Dokter umum berpengalaman dengan fokus pada pelayanan kesehatan primer.",
    licenseNumber: "STR-11001",
  },
  {
    email: "dokter.anak@mediconnect.com",
    password: "DokterAnak123!",
    fullName: "dr. Siti Nurhaliza, Sp.A",
    phone: "081300000002",
    specialization: "Anak",
    city: "Bandung",
    address: "Jl. Dago No. 45, Bandung",
    experience: 8,
    fees: 200000,
    status: "approved",
    timings: { start: "07:00", end: "12:00" },
    bio: "Dokter spesialis anak dengan keahlian di bidang tumbuh kembang dan imunisasi.",
    licenseNumber: "STR-11002",
  },
  {
    email: "dokter.pending@mediconnect.com",
    password: "Pending123!",
    fullName: "dr. Budi Hartono, Sp.JP",
    phone: "081300000003",
    specialization: "Jantung",
    city: "Surabaya",
    address: "Jl. Basuki Rahmat No. 20, Surabaya",
    experience: 15,
    fees: 350000,
    status: "pending",
    timings: { start: "13:00", end: "17:00" },
    bio: "Spesialis jantung dan pembuluh darah.",
    licenseNumber: "STR-11003",
  },
  // 9 additional doctors (dokter01..dokter09)
  {
    email: "dokter01@mediconnect.com",
    password: "Dokter123!",
    fullName: "drg. Ratna Dewi",
    phone: "081300000004",
    specialization: "Gigi",
    city: "Yogyakarta",
    address: "Jl. Malioboro No. 15, Yogyakarta",
    experience: 6,
    fees: 175000,
    status: "approved",
    timings: { start: "08:00", end: "17:00" },
    bio: "Dokter gigi dengan spesialisasi konservasi gigi dan estetik.",
    licenseNumber: "STR-11004",
  },
  {
    email: "dokter02@mediconnect.com",
    password: "Dokter123!",
    fullName: "dr. Dewi Anggraeni, Sp.KK",
    phone: "081300000005",
    specialization: "Kulit",
    city: "Jakarta",
    address: "Jl. Gatot Subroto No. 88, Jakarta Selatan",
    experience: 12,
    fees: 250000,
    status: "approved",
    timings: { start: "13:00", end: "17:00" },
    bio: "Spesialis kulit dan kelamin dengan fokus dermatologi kosmetik.",
    licenseNumber: "STR-11005",
  },
  {
    email: "dokter03@mediconnect.com",
    password: "Dokter123!",
    fullName: "dr. Rizki Pratama, Sp.M",
    phone: "081300000006",
    specialization: "Mata",
    city: "Bandung",
    address: "Jl. Pasteur No. 30, Bandung",
    experience: 9,
    fees: 225000,
    status: "approved",
    timings: { start: "07:00", end: "12:00" },
    bio: "Spesialis mata dengan keahlian bedah katarak dan lasik.",
    licenseNumber: "STR-11006",
  },
  {
    email: "dokter04@mediconnect.com",
    password: "Dokter123!",
    fullName: "dr. Rina Susanti, Sp.OG",
    phone: "081300000007",
    specialization: "Kandungan",
    city: "Medan",
    address: "Jl. Diponegoro No. 55, Medan",
    experience: 14,
    fees: 300000,
    status: "approved",
    timings: { start: "08:00", end: "17:00" },
    bio: "Dokter spesialis kandungan dan kebidanan berpengalaman.",
    licenseNumber: "STR-11007",
  },
  {
    email: "dokter05@mediconnect.com",
    password: "Dokter123!",
    fullName: "dr. Hendra Wijaya, Sp.S",
    phone: "081300000008",
    specialization: "Saraf",
    city: "Semarang",
    address: "Jl. Pandanaran No. 12, Semarang",
    experience: 18,
    fees: 275000,
    status: "approved",
    timings: { start: "18:00", end: "21:00" },
    bio: "Ahli neurologi dengan pengalaman menangani epilepsi dan stroke.",
    licenseNumber: "STR-11008",
  },
  {
    email: "dokter06@mediconnect.com",
    password: "Dokter123!",
    fullName: "dr. Agus Setiawan, Sp.THT-KL",
    phone: "081300000009",
    specialization: "THT",
    city: "Surabaya",
    address: "Jl. Pemuda No. 60, Surabaya",
    experience: 7,
    fees: 200000,
    status: "pending",
    timings: { start: "08:00", end: "17:00" },
    bio: "Spesialis THT dengan keahlian endoskopi sinus.",
    licenseNumber: "STR-11009",
  },
  {
    email: "dokter07@mediconnect.com",
    password: "Dokter123!",
    fullName: "dr. Indra Gunawan, Sp.PD",
    phone: "081300000010",
    specialization: "Penyakit Dalam",
    city: "Jakarta",
    address: "Jl. Rasuna Said No. 25, Jakarta Selatan",
    experience: 20,
    fees: 350000,
    status: "approved",
    timings: { start: "07:00", end: "12:00" },
    bio: "Internist senior dengan keahlian di bidang endokrinologi dan diabetes.",
    licenseNumber: "STR-11010",
  },
  {
    email: "dokter08@mediconnect.com",
    password: "Dokter123!",
    fullName: "dr. Fajar Nugroho, Sp.OT",
    phone: "081300000011",
    specialization: "Bedah Tulang",
    city: "Yogyakarta",
    address: "Jl. Affandi No. 8, Yogyakarta",
    experience: 11,
    fees: 400000,
    status: "pending",
    timings: { start: "13:00", end: "17:00" },
    bio: "Spesialis bedah ortopedi dengan keahlian artroskopi.",
    licenseNumber: "STR-11011",
  },
  {
    email: "dokter09@mediconnect.com",
    password: "Dokter123!",
    fullName: "dr. Maya Putri, Sp.KJ",
    phone: "081300000012",
    specialization: "Psikiatri",
    city: "Medan",
    address: "Jl. Gatot Subroto No. 100, Medan",
    experience: 5,
    fees: 250000,
    status: "rejected",
    timings: { start: "18:00", end: "21:00" },
    bio: "Psikiater muda dengan minat di bidang gangguan kecemasan dan depresi.",
    licenseNumber: "STR-11012",
  },
];

// ─── DEMO PATIENT ──────────────────────────────────────────────────────
const demoPatient = {
  fullName: "Pasien Demo",
  email: "pasien@mediconnect.com",
  password: hash("Pasien123!"),
  phone: "081400000001",
  type: "user",
  isdoctor: false,
  gender: "male",
  city: "Jakarta",
  birthDate: new Date("1990-05-15"),
  bloodType: "O+",
};

// ─── SEED ──────────────────────────────────────────────────────────────
async function seed() {
  await connectToDB();
  console.log("\n🌱  seedAccess.js — Memulai seeding...\n");

  if (RESET) {
    console.log("🗑  --reset: Menghapus data demo @mediconnect.com ...");
    const demoEmails = [
      ...admins.map((a) => a.email),
      ...doctorsData.map((d) => d.email),
      demoPatient.email,
    ];
    const demoUsers = await User.find({ email: { $in: demoEmails } }).select("_id");
    const demoUserIds = demoUsers.map((u) => u._id);
    await Appointment.deleteMany({ userId: { $in: demoUserIds } });
    await Doctor.deleteMany({ userId: { $in: demoUserIds } });
    await User.deleteMany({ email: { $in: demoEmails } });
    console.log("   Selesai menghapus data demo.\n");
  }

  // ── Admins ──
  const adminResults = [];
  for (const adminData of admins) {
    const user = await upsertUser(adminData);
    adminResults.push({ email: adminData.email, level: adminData.adminLevel, _id: user._id });
  }

  // ── Doctors ──
  const doctorResults = [];
  const approvedDoctorIds = []; // for appointment generation
  const approvedDoctors = [];

  for (const d of doctorsData) {
    const userData = {
      fullName: d.fullName,
      email: d.email,
      password: hash(d.password),
      phone: d.phone,
      type: "user",
      isdoctor: d.status === "approved",
    };
    const user = await upsertUser(userData);

    const doctorData = {
      userId: user._id,
      fullName: d.fullName,
      email: d.email,
      phone: d.phone,
      address: d.address,
      city: d.city,
      specialization: d.specialization,
      specialtyIcon: specialtyIcons[d.specialization] || "stethoscope",
      bio: d.bio,
      experience: d.experience,
      fees: d.fees,
      status: d.status,
      timings: d.timings,
      licenseNumber: d.licenseNumber,
      licenseFileUrl: "",
      ratingAvg: d.status === "approved" ? +(3.5 + Math.random() * 1.5).toFixed(2) : 0,
      ratingCount: d.status === "approved" ? Math.floor(5 + Math.random() * 50) : 0,
    };

    let doctor = await Doctor.findOne({ userId: user._id });
    if (doctor) {
      Object.assign(doctor, doctorData);
      await doctor.save();
    } else {
      doctor = await Doctor.create(doctorData);
    }

    if (d.status === "approved") {
      doctor.verifiedBy = adminResults[0]._id;
      doctor.verifiedAt = new Date(Date.now() - Math.random() * 30 * 24 * 3600 * 1000);
      await doctor.save();
      approvedDoctorIds.push(doctor._id);
      approvedDoctors.push(doctor);
    }

    doctorResults.push({
      email: d.email,
      password: d.password,
      status: d.status,
      specialization: d.specialization,
      city: d.city,
      doctorId: doctor._id,
    });
  }

  // ── Demo Patient ──
  const patient = await upsertUser(demoPatient);

  // Add admin notifications (doctor pending verification)
  const pendingDocs = doctorResults.filter((d) => d.status === "pending");
  for (const admin of adminResults) {
    const adminUser = await User.findById(admin._id);
    if (adminUser && adminUser.notification.length === 0) {
      for (const pd of pendingDocs) {
        adminUser.notification.push({
          type: "apply-doctor-request",
          message: `${pd.email} mengajukan verifikasi akun dokter (${pd.specialization})`,
          onClickPath: "/admin/doctors",
          createdAt: new Date(),
        });
      }
      await adminUser.save();
    }
  }

  // Add doctor notifications (appointment reminders) for approved doctors
  for (const doc of approvedDoctors) {
    const docUser = await User.findById(doc.userId);
    if (docUser && docUser.notification.length === 0) {
      docUser.notification.push({
        type: "info",
        message: "Selamat datang di MediConnect! Profil Anda telah disetujui.",
        onClickPath: "/doctor/dashboard",
        createdAt: new Date(),
      });
      await docUser.save();
    }
  }

  // ── 10 Extra patients ──
  const extraPatientEmails = [];
  for (let i = 1; i <= 10; i++) {
    const email = `pasien${String(i).padStart(2, "0")}@mediconnect.com`;
    const names = [
      "Andi Wijaya", "Putri Rahayu", "Budi Santoso", "Dewi Lestari",
      "Rudi Hartono", "Sari Utami", "Doni Prasetyo", "Lia Permata",
      "Yusuf Rahman", "Nadia Fitri",
    ];
    await upsertUser({
      fullName: names[i - 1],
      email,
      password: hash("Pasien123!"),
      phone: `08140000${String(i).padStart(4, "0")}`,
      type: "user",
      isdoctor: false,
      city: ["Jakarta", "Bandung", "Surabaya", "Yogyakarta", "Medan", "Semarang"][i % 6],
    });
    extraPatientEmails.push(email);
  }

  // ── 25 appointments ──
  const allPatientEmails = [demoPatient.email, ...extraPatientEmails];
  const statuses = [
    ...Array(10).fill("completed"),
    ...Array(6).fill("approved"),
    ...Array(4).fill("pending"),
    ...Array(3).fill("cancelled"),
    ...Array(2).fill("rejected"),
  ];

  const complaints = {
    Umum: ["Demam dan batuk 3 hari", "Sakit kepala berulang", "Mual dan lemas"],
    Anak: ["Demam tinggi pada anak", "Batuk pilek tidak sembuh", "Ruam kulit pada anak"],
    Jantung: ["Nyeri dada saat olahraga", "Sesak napas mendadak", "Palpitasi jantung"],
    Kulit: ["Jerawat meradang", "Ruam merah gatal", "Eksim kambuh"],
    Gigi: ["Sakit gigi bawah kanan", "Gusi bengkak dan berdarah", "Gigi berlubang"],
    Mata: ["Mata kabur dan berair", "Mata merah dan gatal", "Penglihatan menurun"],
    Kandungan: ["Pemeriksaan kehamilan rutin", "Nyeri perut bawah", "Konsultasi KB"],
    Saraf: ["Migrain berulang", "Kesemutan tangan dan kaki", "Vertigo berkepanjangan"],
    THT: ["Telinga berdengung", "Radang tenggorokan", "Hidung tersumbat kronis"],
    "Penyakit Dalam": ["Gula darah tinggi", "Kolesterol tinggi", "Nyeri lambung kronis"],
    "Bedah Tulang": ["Nyeri lutut saat berjalan", "Cedera bahu olahraga", "Sakit punggung bawah"],
    Psikiatri: ["Sulit tidur dan cemas", "Mood swing berkepanjangan", "Stres berat"],
  };

  if (approvedDoctors.length > 0) {
    // Clear existing demo appointments if reset
    const patientUsers = await User.find({ email: { $in: allPatientEmails } }).select("_id");
    const patientIds = patientUsers.map((u) => u._id);

    if (RESET) {
      await Appointment.deleteMany({ userId: { $in: patientIds } });
    }

    const existingCount = await Appointment.countDocuments({ userId: { $in: patientIds } });
    if (existingCount === 0) {
      const slotTracker = {}; // doctorId-date-time => true

      for (let i = 0; i < 25; i++) {
        const status = statuses[i % statuses.length];
        const pUser = patientUsers[i % patientUsers.length];
        const doctor = approvedDoctors[i % approvedDoctors.length];
        const spec = doctor.specialization;
        const complaintList = complaints[spec] || ["Konsultasi umum"];
        const complaint = complaintList[i % complaintList.length];

        // Generate a date: past for completed/rejected/cancelled, future for pending/approved
        let dayOffset;
        if (status === "completed" || status === "rejected" || status === "cancelled") {
          dayOffset = -(Math.floor(Math.random() * 55) + 5); // 5-60 days ago
        } else {
          dayOffset = Math.floor(Math.random() * 12) + 2; // 2-14 days ahead
        }
        const apptDate = new Date();
        apptDate.setDate(apptDate.getDate() + dayOffset);
        const dateStr = apptDate.toISOString().slice(0, 10);

        // Pick a slot
        const start = doctor.timings.start;
        const end = doctor.timings.end;
        const step = doctor.slotMinutes || 30;
        const startMin = parseInt(start.split(":")[0]) * 60 + parseInt(start.split(":")[1]);
        const endMin = parseInt(end.split(":")[0]) * 60 + parseInt(end.split(":")[1]);
        const totalSlots = Math.floor((endMin - startMin) / step);

        let time = null;
        for (let s = 0; s < totalSlots; s++) {
          const slotMin = startMin + s * step;
          const hh = String(Math.floor(slotMin / 60)).padStart(2, "0");
          const mm = String(slotMin % 60).padStart(2, "0");
          const candidate = `${hh}:${mm}`;
          const key = `${doctor._id}-${dateStr}-${candidate}`;
          if (!slotTracker[key]) {
            slotTracker[key] = true;
            time = candidate;
            break;
          }
        }
        if (!time) continue; // skip if all slots taken

        // Build slot bounds
        const [y, m, d2] = dateStr.split("-").map(Number);
        const [hh2, mm2] = time.split(":").map(Number);
        const wallUtc = Date.UTC(y, m - 1, d2, hh2, mm2, 0);
        const slotStart = new Date(wallUtc - 7 * 3600 * 1000); // Asia/Jakarta UTC+7
        const slotEnd = new Date(slotStart.getTime() + step * 60 * 1000);

        const apptPayload = {
          userId: pUser._id,
          doctorId: doctor._id,
          userInfo: { fullName: pUser.fullName || "Pasien", email: pUser.email || "", phone: pUser.phone || "" },
          doctorInfo: {
            fullName: doctor.fullName,
            specialization: doctor.specialization,
            specialtyIcon: specialtyIcons[doctor.specialization] || "stethoscope",
            phone: doctor.phone,
            address: doctor.address,
            city: doctor.city,
            fees: doctor.fees,
          },
          date: new Date(`${dateStr}T00:00:00.000Z`),
          time,
          slotStart,
          slotEnd,
          complaint,
          reason: complaint,
          status,
        };

        // Add visitNote for completed
        if (status === "completed") {
          apptPayload.visitNote = {
            diagnosis: `Diagnosis untuk keluhan: ${complaint}`,
            prescription: "Paracetamol 3x500mg, Vitamin C 1x1000mg",
            advice: "Istirahat cukup, banyak minum air putih, kontrol 1 minggu lagi",
            followUpDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
          };
          apptPayload.notes = `Diagnosis untuk keluhan: ${complaint} — Istirahat cukup`;
        }

        try {
          await Appointment.create(apptPayload);
        } catch (err) {
          if (err.code === 11000) continue; // skip duplicates
          console.warn(`  ⚠ Appointment skip: ${err.message}`);
        }
      }
    }
  }

  // ── Patient welcome notification ──
  const patientUser = await User.findOne({ email: demoPatient.email });
  if (patientUser && patientUser.notification.length === 0) {
    patientUser.notification.push({
      type: "info",
      message: "Selamat datang di MediConnect! Cari dokter dan buat janji temu pertama Anda.",
      onClickPath: "/user/doctors",
      createdAt: new Date(),
    });
    await patientUser.save();
  }

  // ── Print summary ──
  console.log("╔══════════════════════════════════════════════════════════════════════════════╗");
  console.log("║                        RINGKASAN AKUN DEMO MEDICONNECT                      ║");
  console.log("╠══════════════════════════════════════════════════════════════════════════════╣");
  console.log("║  PERAN         │  EMAIL                              │  PASSWORD            ║");
  console.log("╠══════════════════════════════════════════════════════════════════════════════╣");
  for (const a of admins) {
    console.log(`║  Admin(${a.adminLevel.padEnd(11)}) │  ${a.email.padEnd(35)} │  ${a.email === "admin@mediconnect.com" ? "Admin123!" : a.email === "verifikator@mediconnect.com" ? "Verif123!" : "Support123!"}`.padEnd(79) + "║");
  }
  console.log("╠──────────────────────────────────────────────────────────────────────────────╣");
  for (const d of doctorResults) {
    const statusBadge = d.status === "approved" ? "✅" : d.status === "pending" ? "⏳" : "❌";
    console.log(`║  Dokter ${statusBadge}     │  ${d.email.padEnd(35)} │  ${d.password}`.padEnd(79) + "║");
  }
  console.log("╠──────────────────────────────────────────────────────────────────────────────╣");
  console.log(`║  Pasien        │  pasien@mediconnect.com              │  Pasien123!`.padEnd(79) + "║");
  for (let i = 1; i <= 10; i++) {
    console.log(`║  Pasien        │  pasien${String(i).padStart(2, "0")}@mediconnect.com            │  Pasien123!`.padEnd(79) + "║");
  }
  console.log("╚══════════════════════════════════════════════════════════════════════════════╝");
  console.log(`\n✅  Seeding selesai! Total: ${admins.length} admin, ${doctorResults.length} dokter, ${1 + 10} pasien, 25 appointment\n`);

  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌  Seed error:", err);
  process.exit(1);
});
