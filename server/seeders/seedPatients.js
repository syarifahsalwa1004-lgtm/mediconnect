#!/usr/bin/env node
/**
 * seedPatients.js — Seeds 30 realistic patients with varied profiles,
 * appointments across all statuses, dummy documents, and notifications.
 *
 * Usage:
 *   node seeders/seedPatients.js          # upsert (idempotent)
 *   node seeders/seedPatients.js --reset  # delete patient demo data, then recreate
 *
 * Assumes: admins and doctors already exist (run seedAccess.js first).
 * Refuses to run if NODE_ENV=production.
 */

require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");
const connectToDB = require("../config/connectToDB");
const User = require("../schemas/userModel");
const Doctor = require("../schemas/docModel");
const Appointment = require("../schemas/appointmentModel");

if (process.env.NODE_ENV === "production") {
  console.error("❌  Seed ditolak: NODE_ENV=production.");
  process.exit(1);
}

const SALT = 10;
const RESET = process.argv.includes("--reset");
const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const hash = (pw) => bcrypt.hashSync(pw, SALT);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// ─── Patient profiles ──────────────────────────────────────────────────
const cities = ["Jakarta", "Bandung", "Surabaya", "Yogyakarta", "Medan", "Semarang"];
const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const allergyPool = ["Penisilin", "Seafood", "Debu", "Kacang", "Sulfa", "Lateks"];
const chronicPool = ["Hipertensi", "Diabetes Mellitus", "Asma", "Kolesterol Tinggi", "GERD"];

const patientProfiles = [
  // 3 fixed credentials
  { email: "pasien.baru@mediconnect.com", password: "PasienBaru123!", fullName: "Farhan Maulana", gender: "male", ageYears: 28, city: "Jakarta", pattern: "new" },
  { email: "pasien@mediconnect.com", password: "Pasien123!", fullName: "Rina Kartika", gender: "female", ageYears: 35, city: "Bandung", pattern: "active" },
  { email: "pasien.lama@mediconnect.com", password: "PasienLama123!", fullName: "Haji Sudirman", gender: "male", ageYears: 68, city: "Surabaya", pattern: "old" },
  // 27 more (pasien01..pasien27)
  { fullName: "Ayu Lestari", gender: "female", ageYears: 30, city: "Jakarta", pattern: "active" },
  { fullName: "Bima Setiawan", gender: "male", ageYears: 42, city: "Bandung", pattern: "active" },
  { fullName: "Citra Dewi", gender: "female", ageYears: 25, city: "Surabaya", pattern: "new" },
  { fullName: "Dian Pratama", gender: "male", ageYears: 55, city: "Yogyakarta", pattern: "old" },
  { fullName: "Eka Putri", gender: "female", ageYears: 22, city: "Medan", pattern: "new" },
  { fullName: "Farid Hidayat", gender: "male", ageYears: 48, city: "Semarang", pattern: "active" },
  { fullName: "Gita Rahmawati", gender: "female", ageYears: 33, city: "Jakarta", pattern: "active" },
  { fullName: "Hasan Basri", gender: "male", ageYears: 60, city: "Bandung", pattern: "old" },
  { fullName: "Intan Permata", gender: "female", ageYears: 27, city: "Surabaya", pattern: "active" },
  { fullName: "Joko Widodo", gender: "male", ageYears: 45, city: "Yogyakarta", pattern: "active" },
  { fullName: "Kartini Sari", gender: "female", ageYears: 38, city: "Medan", pattern: "active" },
  // child patient (special case)
  { fullName: "Luthfi Alfarizi", gender: "male", ageYears: 8, city: "Jakarta", pattern: "active", isChild: true, allergies: ["Kacang", "Debu"], emergencyContact: { name: "Siti Alfarizi", phone: "081555000001", relation: "Ibu" } },
  { fullName: "Mega Surya", gender: "female", ageYears: 50, city: "Semarang", pattern: "old" },
  { fullName: "Nanda Kusuma", gender: "male", ageYears: 29, city: "Jakarta", pattern: "new" },
  { fullName: "Oktavia Sari", gender: "female", ageYears: 36, city: "Bandung", pattern: "active" },
  { fullName: "Putra Ramadan", gender: "male", ageYears: 20, city: "Surabaya", pattern: "new" },
  { fullName: "Qori Fatimah", gender: "female", ageYears: 41, city: "Yogyakarta", pattern: "active" },
  // elderly with multiple chronic (special case)
  { fullName: "Raden Soeharto", gender: "male", ageYears: 75, city: "Jakarta", pattern: "old", chronic: ["Hipertensi", "Diabetes Mellitus", "Kolesterol Tinggi"], isElderly: true },
  { fullName: "Sinta Maharani", gender: "female", ageYears: 32, city: "Medan", pattern: "active" },
  { fullName: "Taufik Hidayat", gender: "male", ageYears: 46, city: "Semarang", pattern: "old" },
  { fullName: "Umi Kalsum", gender: "female", ageYears: 53, city: "Jakarta", pattern: "old" },
  // patient with all cancelled (special case)
  { fullName: "Vino Bastian", gender: "male", ageYears: 34, city: "Bandung", pattern: "active", allCancelled: true },
  // child patient #2
  { fullName: "Wulan Sari", gender: "female", ageYears: 12, city: "Surabaya", pattern: "new", isChild: true, emergencyContact: { name: "Agus Sari", phone: "081555000002", relation: "Ayah" } },
  // applying to be doctor (special case)
  { fullName: "Xander Pratama", gender: "male", ageYears: 30, city: "Yogyakarta", pattern: "new", applyingDoctor: true },
  { fullName: "Yanti Susilo", gender: "female", ageYears: 28, city: "Medan", pattern: "new", applyingDoctor: true },
  { fullName: "Zainal Abidin", gender: "male", ageYears: 62, city: "Semarang", pattern: "old" },
];

// Complaints matched to specialization
const complaintsBySpec = {
  Umum: ["Demam 3 hari tidak turun", "Batuk berdahak berkepanjangan", "Lemas dan tidak nafsu makan", "Pusing dan mual", "Flu berat"],
  Anak: ["Demam tinggi pada anak", "Batuk pilek anak tidak membaik", "Ruam kulit merah", "Anak tidak mau makan", "Diare pada anak"],
  Jantung: ["Nyeri dada saat olahraga", "Sesak napas mendadak", "Palpitasi jantung", "Kaki bengkak", "Tekanan darah tidak stabil"],
  Kulit: ["Jerawat meradang parah", "Eksim kambuh", "Gatal-gatal seluruh badan", "Bercak putih di kulit", "Kulit kering dan bersisik"],
  Gigi: ["Sakit gigi belakang kanan", "Gusi bengkak", "Gigi berlubang besar", "Karang gigi menumpuk", "Gigi sensitif terhadap dingin"],
  Mata: ["Penglihatan kabur", "Mata merah dan gatal", "Mata kering berkepanjangan", "Silau berlebihan", "Floaters mengganggu"],
  Kandungan: ["Pemeriksaan kehamilan rutin", "Nyeri haid berlebihan", "Konsultasi program hamil", "Keputihan abnormal", "USG kontrol"],
  Saraf: ["Migrain berulang", "Kesemutan tangan kaki", "Vertigo mendadak", "Nyeri punggung menjalar", "Sulit tidur kronis"],
  THT: ["Telinga berdengung", "Radang tenggorokan berulang", "Hidung tersumbat kronis", "Suara serak tidak membaik", "Mimisan berulang"],
  "Penyakit Dalam": ["Gula darah tidak terkontrol", "Kolesterol tinggi", "Nyeri lambung kronis", "Anemia", "Asam urat tinggi"],
  "Bedah Tulang": ["Nyeri lutut kronis", "Cedera bahu olahraga", "Sakit punggung bawah", "Patah tulang jari", "Nyeri sendi panggul"],
  Psikiatri: ["Sulit tidur dan cemas berlebihan", "Mood swing berkepanjangan", "Stres berat kerja", "Serangan panik", "Depresi ringan"],
};

const diagnosisBySpec = {
  Umum: "ISPA (Infeksi Saluran Pernapasan Atas)",
  Anak: "Faringitis akut pada anak",
  Jantung: "Angina pektoris stabil",
  Kulit: "Dermatitis kontak alergi",
  Gigi: "Pulpitis irreversibel",
  Mata: "Konjungtivitis alergi",
  Kandungan: "Kehamilan normal trimester II",
  Saraf: "Tension-type headache kronik",
  THT: "Rinitis alergi",
  "Penyakit Dalam": "Dispepsia fungsional",
  "Bedah Tulang": "Osteoarthritis genu bilateral",
  Psikiatri: "Gangguan kecemasan umum (GAD)",
};

const prescriptionBySpec = {
  Umum: "Paracetamol 3x500mg, Ambroxol 3x30mg, Vitamin C 1x1000mg",
  Anak: "Paracetamol syrup 3x5ml, Ambroxol syrup 2x5ml",
  Jantung: "Aspirin 1x80mg, Atorvastatin 1x20mg, Bisoprolol 1x2.5mg",
  Kulit: "Cetirizine 1x10mg, Hydrocortisone cream 2x/hari",
  Gigi: "Amoxicillin 3x500mg, Ibuprofen 3x400mg",
  Mata: "Tetes mata antihistamin 3x1 tetes, Artificial tears 4x1 tetes",
  Kandungan: "Asam folat 1x400mcg, Kalsium 1x500mg, Fe tablet 1x1",
  Saraf: "Sumatriptan 1x50mg PRN, Amitriptyline 1x10mg malam",
  THT: "Cetirizine 1x10mg, Pseudoephedrine 3x60mg, NaCl spray 3x2 semprot",
  "Penyakit Dalam": "Omeprazole 2x20mg, Sucralfate 3x10ml, Domperidone 3x10mg",
  "Bedah Tulang": "Meloxicam 1x15mg, Glucosamine 2x500mg, Fisioterapi 2x/minggu",
  Psikiatri: "Sertraline 1x50mg pagi, Alprazolam 0.5mg malam PRN",
};

// ─── Dummy documents ───────────────────────────────────────────────────
const dummyDocuments = [
  { name: "hasil-lab-darah-lengkap.pdf", type: "application/pdf", specs: ["Umum", "Penyakit Dalam", "Jantung", "Anak"] },
  { name: "hasil-lab-urine.pdf", type: "application/pdf", specs: ["Umum", "Penyakit Dalam", "Kandungan"] },
  { name: "rontgen-thorax.png", type: "image/png", specs: ["Umum", "Jantung", "Penyakit Dalam"] },
  { name: "rontgen-lutut.png", type: "image/png", specs: ["Bedah Tulang"] },
  { name: "rontgen-sinus.png", type: "image/png", specs: ["THT"] },
  { name: "resep-dokter-01.pdf", type: "application/pdf", specs: ["*"] },
  { name: "resep-dokter-02.pdf", type: "application/pdf", specs: ["*"] },
  { name: "surat-rujukan-rs.pdf", type: "application/pdf", specs: ["*"] },
  { name: "surat-rujukan-spesialis.pdf", type: "application/pdf", specs: ["*"] },
  { name: "hasil-ekg.pdf", type: "application/pdf", specs: ["Jantung"] },
  { name: "hasil-usg-kandungan.pdf", type: "application/pdf", specs: ["Kandungan"] },
  { name: "hasil-ct-scan-kepala.pdf", type: "application/pdf", specs: ["Saraf"] },
  { name: "hasil-audiometri.pdf", type: "application/pdf", specs: ["THT"] },
  { name: "foto-kulit-lesi.jpg", type: "image/jpeg", specs: ["Kulit"] },
  { name: "hasil-lab-gula-darah.pdf", type: "application/pdf", specs: ["Penyakit Dalam"] },
  { name: "hasil-rontgen-gigi.png", type: "image/png", specs: ["Gigi"] },
  { name: "hasil-pemeriksaan-mata.pdf", type: "application/pdf", specs: ["Mata"] },
  { name: "hasil-mri-tulang-belakang.pdf", type: "application/pdf", specs: ["Bedah Tulang", "Saraf"] },
  { name: "catatan-psikolog.pdf", type: "application/pdf", specs: ["Psikiatri"] },
  { name: "hasil-lab-tiroid.pdf", type: "application/pdf", specs: ["Penyakit Dalam", "Umum"] },
];

function createDummyFiles() {
  const created = [];
  for (const doc of dummyDocuments) {
    const filename = `seed-${doc.name}`;
    const filepath = path.join(UPLOAD_DIR, filename);
    if (!fs.existsSync(filepath)) {
      const ext = path.extname(doc.name);
      let content;
      if (ext === ".pdf") {
        content = Buffer.from(`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\nxref\n0 3\ntrailer<</Size 3/Root 1 0 R>>\nstartxref\n0\n%%EOF\n`);
      } else if (ext === ".png") {
        // Minimal 1x1 PNG
        content = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVQI12NgAAIABQABNjN9GQAAAAlwSFlzAAAWJQAAFiUBSVIk8AAAABl0RVh0U29mdHdhcmUAcGFpbnQubmV0IDQuMC4xMkMEa+wAAAANSURBVBhXY/j//z8DAAj8Av6IXwbgAAAAAElFTkSuQmCC", "base64");
      } else {
        // Minimal JPEG
        content = Buffer.from("/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//", "base64");
      }
      fs.writeFileSync(filepath, content);
    }
    created.push({ ...doc, filename, size: fs.statSync(filepath).size });
  }
  return created;
}

function getDocForSpec(spec, dummyFiles) {
  const matching = dummyFiles.filter((d) => d.specs.includes(spec) || d.specs.includes("*"));
  return matching.length > 0 ? pick(matching) : pick(dummyFiles);
}

// ─── MAIN SEED ─────────────────────────────────────────────────────────
async function seed() {
  await connectToDB();
  console.log("\n🌱  seedPatients.js — Memulai seeding pasien...\n");

  // Create dummy files
  const dummyFiles = createDummyFiles();
  console.log(`📄  ${dummyFiles.length} file dummy dibuat di uploads/`);

  // Get approved doctors
  const approvedDoctors = await Doctor.find({ status: "approved" }).lean();
  if (approvedDoctors.length === 0) {
    console.error("❌  Tidak ada dokter approved. Jalankan seedAccess.js terlebih dahulu.");
    process.exit(1);
  }
  console.log(`👨‍⚕️  ${approvedDoctors.length} dokter approved ditemukan.\n`);

  // All patient emails for reset
  const allEmails = patientProfiles.map((p, i) => {
    if (p.email) return p.email;
    return `pasien${String(i - 2).padStart(2, "0")}@mediconnect.com`; // -2 because 3 fixed first
  });

  if (RESET) {
    console.log("🗑  --reset: Menghapus data pasien demo...");
    const existing = await User.find({ email: { $in: allEmails } }).select("_id");
    const ids = existing.map((u) => u._id);
    await Appointment.deleteMany({ userId: { $in: ids } });
    // Remove doctor applications by these patients
    await Doctor.deleteMany({ userId: { $in: ids } });
    await User.deleteMany({ email: { $in: allEmails } });
    // Clean up dummy files
    for (const f of dummyFiles) {
      const fp = path.join(UPLOAD_DIR, f.filename);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }
    // Recreate dummy files
    createDummyFiles();
    console.log("   Selesai.\n");
  }

  // ── Create patients ──
  const patientRecords = [];
  let emailCounter = 1;

  for (let idx = 0; idx < patientProfiles.length; idx++) {
    const p = patientProfiles[idx];
    const email = p.email || `pasien${String(emailCounter++).padStart(2, "0")}@mediconnect.com`;
    if (!p.email) {
      // Auto-increment for non-fixed
    }
    const pw = p.password || "Pasien123!";

    const birthDate = new Date();
    birthDate.setFullYear(birthDate.getFullYear() - p.ageYears);
    birthDate.setMonth(randInt(0, 11));
    birthDate.setDate(randInt(1, 28));

    const userData = {
      fullName: p.fullName,
      email,
      password: hash(pw),
      phone: `08${randInt(10, 99)}${String(randInt(1000000, 9999999))}`,
      type: "user",
      isdoctor: false,
      birthDate,
      gender: p.gender,
      city: p.city,
      address: `Jl. ${pick(["Merdeka", "Sudirman", "Gatot Subroto", "Ahmad Yani", "Diponegoro", "Kartini", "Imam Bonjol", "Pemuda"])} No. ${randInt(1, 200)}, ${p.city}`,
      bloodType: pick(bloodTypes),
      allergies: p.allergies || (Math.random() > 0.5 ? [pick(allergyPool)] : []),
      chronicConditions: p.chronic || (p.ageYears > 50 && Math.random() > 0.4 ? [pick(chronicPool)] : []),
      emergencyContact: p.emergencyContact || (p.isChild ? { name: "Orang Tua", phone: `0812${randInt(1000000, 9999999)}`, relation: "Orang Tua" } : undefined),
      notification: [],
      seennotification: [],
      documents: [],
    };

    let user = await User.findOne({ email });
    if (user) {
      // Update profile fields but keep existing password if already set
      const { password: _pw, ...updateFields } = userData;
      Object.assign(user, updateFields);
      await user.save();
    } else {
      user = await User.create(userData);
    }

    patientRecords.push({
      user,
      email,
      password: pw,
      pattern: p.pattern,
      isChild: p.isChild || false,
      isElderly: p.isElderly || false,
      allCancelled: p.allCancelled || false,
      applyingDoctor: p.applyingDoctor || false,
    });
  }

  console.log(`👤  ${patientRecords.length} pasien dibuat/diperbarui.`);

  // ── Handle special cases: patients applying to be doctor ──
  for (const pr of patientRecords.filter((p) => p.applyingDoctor)) {
    const existing = await Doctor.findOne({ userId: pr.user._id });
    if (!existing) {
      await Doctor.create({
        userId: pr.user._id,
        fullName: `dr. ${pr.user.fullName}`,
        email: pr.email,
        phone: pr.user.phone,
        address: pr.user.address || "Jl. Contoh No. 1",
        city: pr.user.city || "Jakarta",
        specialization: "Umum",
        experience: 2,
        fees: 100000,
        status: "pending",
        timings: { start: "08:00", end: "12:00" },
        bio: "Sedang mengajukan verifikasi sebagai dokter.",
        licenseNumber: `STR-PEND-${randInt(10000, 99999)}`,
      });
    }
    console.log(`  📋  ${pr.email} mendaftar sebagai dokter (pending)`);
  }

  // ── Generate appointments ──
  console.log("\n📅  Membuat appointment...");

  const slotTracker = new Set();
  let totalAppointments = 0;
  let totalDocuments = 0;

  for (const pr of patientRecords) {
    let appointmentCount;
    if (pr.pattern === "new") {
      appointmentCount = 0;
    } else if (pr.pattern === "active") {
      appointmentCount = randInt(3, 8);
    } else {
      // old
      appointmentCount = randInt(12, 25);
    }

    if (pr.allCancelled && appointmentCount === 0) appointmentCount = 5;

    // Check existing appointments
    const existingAppts = await Appointment.countDocuments({ userId: pr.user._id });
    if (existingAppts >= appointmentCount) {
      totalAppointments += existingAppts;
      continue;
    }
    const toCreate = appointmentCount - existingAppts;

    // Status distribution: 40% completed, 25% approved, 15% pending, 10% cancelled, 10% rejected
    const statusWeights = pr.allCancelled
      ? [{ s: "cancelled", w: 1 }]
      : [
          { s: "completed", w: 0.4 },
          { s: "approved", w: 0.25 },
          { s: "pending", w: 0.15 },
          { s: "cancelled", w: 0.1 },
          { s: "rejected", w: 0.1 },
        ];

    // For "old" patients, pick a "regular" doctor for repeat visits
    const regularDoctor = pr.pattern === "old" ? pick(approvedDoctors) : null;

    for (let a = 0; a < toCreate; a++) {
      const r = Math.random();
      let status;
      let cumW = 0;
      for (const sw of statusWeights) {
        cumW += sw.w;
        if (r <= cumW) {
          status = sw.s;
          break;
        }
      }
      if (!status) status = "completed";

      // Pick doctor: old patients use regular doctor ~60% of the time
      const doctor =
        regularDoctor && Math.random() < 0.6 ? regularDoctor : pick(approvedDoctors);
      const spec = doctor.specialization;
      const complaintList = complaintsBySpec[spec] || complaintsBySpec.Umum;
      const complaint = pick(complaintList);

      // Date: past for completed/rejected/cancelled, future for pending/approved
      let dayOffset;
      if (status === "completed" || status === "rejected" || status === "cancelled") {
        dayOffset = -(randInt(2, 60));
      } else if (status === "approved") {
        dayOffset = randInt(1, 14);
      } else {
        dayOffset = randInt(1, 14);
      }

      const apptDate = new Date();
      apptDate.setDate(apptDate.getDate() + dayOffset);
      const dateStr = apptDate.toISOString().slice(0, 10);

      // Slot
      const start = doctor.timings?.start || "08:00";
      const end = doctor.timings?.end || "17:00";
      const step = doctor.slotMinutes || 30;
      const startMin = parseInt(start.split(":")[0]) * 60 + parseInt(start.split(":")[1]);
      const endMin = parseInt(end.split(":")[0]) * 60 + parseInt(end.split(":")[1]);
      const totalSlots = Math.floor((endMin - startMin) / step);

      let time = null;
      const shuffled = Array.from({ length: totalSlots }, (_, i) => i).sort(() => Math.random() - 0.5);
      for (const s of shuffled) {
        const slotMin = startMin + s * step;
        const hh = String(Math.floor(slotMin / 60)).padStart(2, "0");
        const mm = String(slotMin % 60).padStart(2, "0");
        const candidate = `${hh}:${mm}`;
        const key = `${doctor._id}-${dateStr}-${candidate}`;
        if (!slotTracker.has(key)) {
          slotTracker.add(key);
          time = candidate;
          break;
        }
      }
      if (!time) continue;

      // Slot bounds (Asia/Jakarta UTC+7)
      const [y, m, d] = dateStr.split("-").map(Number);
      const [hh, mm] = time.split(":").map(Number);
      const wallUtc = Date.UTC(y, m - 1, d, hh, mm, 0);
      const slotStart = new Date(wallUtc - 7 * 3600 * 1000);
      const slotEnd = new Date(slotStart.getTime() + step * 60 * 1000);

      const payload = {
        userId: pr.user._id,
        doctorId: doctor._id,
        userInfo: {
          fullName: pr.user.fullName,
          email: pr.user.email,
          phone: pr.user.phone,
        },
        doctorInfo: {
          fullName: doctor.fullName,
          specialization: doctor.specialization,
          specialtyIcon: doctor.specialtyIcon || "stethoscope",
          phone: doctor.phone,
          address: doctor.address,
          city: doctor.city || "",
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

      // Visit notes for completed
      if (status === "completed") {
        payload.visitNote = {
          diagnosis: diagnosisBySpec[spec] || "Diagnosis umum",
          prescription: prescriptionBySpec[spec] || "Paracetamol 3x500mg",
          advice: pick([
            "Istirahat cukup, banyak minum air putih, kontrol 1 minggu lagi",
            "Hindari makanan pedas dan berminyak, olahraga ringan teratur",
            "Minum obat sesuai resep, jangan menghentikan obat tanpa konsultasi dokter",
            "Kompres dingin pada area yang nyeri, kurangi aktivitas berat",
          ]),
          followUpDate: new Date(Date.now() + randInt(7, 30) * 24 * 3600 * 1000),
        };
        payload.notes = `${payload.visitNote.diagnosis} — ${payload.visitNote.advice}`;
      }

      // Cancel/reject reason
      if (status === "cancelled") {
        payload.complaint = complaint + " (Dibatalkan)";
      }
      if (status === "rejected") {
        payload.complaint = complaint + " (Ditolak)";
      }

      // Attach document for some appointments (30% chance, more for old patients)
      const docChance = pr.pattern === "old" ? 0.5 : 0.3;
      let docMeta;
      if (Math.random() < docChance && status !== "cancelled") {
        const df = getDocForSpec(spec, dummyFiles);
        docMeta = {
          originalName: df.name,
          filename: df.filename,
          mimetype: df.type,
          size: df.size,
        };
        payload.document = docMeta;
      }

      try {
        const created = await Appointment.create(payload);
        totalAppointments++;

        // Link document to user.documents[]
        if (docMeta) {
          await User.updateOne(
            { _id: pr.user._id },
            {
              $push: {
                documents: {
                  originalName: docMeta.originalName,
                  filename: docMeta.filename,
                  mimetype: docMeta.mimetype,
                  size: docMeta.size,
                  appointmentId: created._id,
                  uploadedAt: created.createdAt || new Date(),
                },
              },
            }
          );
          totalDocuments++;
        }
      } catch (err) {
        if (err.code === 11000) continue;
        console.warn(`  ⚠ Skip: ${err.message}`);
      }
    }
  }

  console.log(`  ✅  ${totalAppointments} appointment baru dibuat.`);
  console.log(`  📎  ${totalDocuments} dokumen terhubung.\n`);

  // ── Notifications ──
  console.log("🔔  Mengisi notifikasi...");

  for (const pr of patientRecords) {
    const user = await User.findById(pr.user._id);
    if (!user) continue;

    // Skip if already has notifications (idempotent)
    if (user.notification.length > 0 || user.seennotification.length > 0) continue;

    const appointments = await Appointment.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .lean();

    if (pr.pattern === "new") {
      // Welcome notification only
      user.notification.push({
        type: "info",
        message: "Selamat datang di MediConnect! Cari dokter dan buat janji temu pertama Anda.",
        onClickPath: "/user/doctors",
        createdAt: new Date(),
      });
    } else {
      // Notifications based on appointment status
      const unread = [];
      const read = [];

      for (const appt of appointments) {
        const docName = appt.doctorInfo?.fullName || "Dokter";
        const dateStr = appt.date ? appt.date.toISOString().slice(0, 10) : "";
        const timeStr = appt.time || "";

        const notif = {
          type: `appointment-${appt.status}`,
          onClickPath: "/user/appointments",
          createdAt: appt.updatedAt || appt.createdAt || new Date(),
        };

        switch (appt.status) {
          case "approved":
            notif.message = `Janji temu Anda dengan ${docName} pada ${dateStr} pukul ${timeStr} telah disetujui`;
            break;
          case "rejected":
            notif.message = `Janji temu Anda dengan ${docName} pada ${dateStr} pukul ${timeStr} ditolak`;
            break;
          case "completed":
            notif.message = `Hasil kunjungan Anda dengan ${docName} pada ${dateStr} sudah tersedia`;
            notif.type = "visit-summary";
            break;
          case "cancelled":
            notif.message = `Janji temu Anda dengan ${docName} pada ${dateStr} pukul ${timeStr} telah dibatalkan`;
            break;
          default:
            notif.message = `Janji temu baru Anda dengan ${docName} pada ${dateStr} pukul ${timeStr} sedang menunggu konfirmasi`;
        }

        // For active: some unread, some read
        if (pr.pattern === "active") {
          if (unread.length < randInt(2, 6)) {
            unread.push(notif);
          } else {
            read.push(notif);
          }
        } else {
          // old pattern: mostly read, some unread
          if (unread.length < 3) {
            unread.push(notif);
          } else {
            read.push(notif);
          }
        }
      }

      // Add reminder notification for future appointments
      const futureAppts = appointments.filter(
        (a) => a.date && a.date > new Date() && ["approved", "pending"].includes(a.status)
      );
      for (const fa of futureAppts.slice(0, 2)) {
        unread.push({
          type: "reminder",
          message: `Pengingat: janji temu dengan ${fa.doctorInfo?.fullName || "Dokter"} pada ${fa.date.toISOString().slice(0, 10)} pukul ${fa.time}`,
          onClickPath: "/user/appointments",
          createdAt: new Date(),
        });
      }

      user.notification = unread;
      user.seennotification = read;
    }

    await user.save();
  }

  // Special: 1 patient with 12+ unread notifications
  const heavyNotifPatient = patientRecords.find((p) => p.isElderly);
  if (heavyNotifPatient) {
    const user = await User.findById(heavyNotifPatient.user._id);
    if (user) {
      while (user.notification.length < 13) {
        user.notification.push({
          type: "info",
          message: pick([
            "Pengingat: kontrol rutin bulanan Anda sudah dekat",
            "Tips kesehatan: periksa tekanan darah secara berkala",
            "Jadwal vaksinasi flu tersedia, hubungi dokter Anda",
            "Hasil lab terbaru sudah bisa diunduh",
            "Pengingat minum obat harian",
          ]),
          onClickPath: "/user/appointments",
          createdAt: new Date(Date.now() - randInt(0, 30) * 24 * 3600 * 1000),
        });
      }
      await user.save();
      console.log(`  📬  ${user.fullName}: ${user.notification.length} notifikasi belum dibaca (special case)`);
    }
  }

  console.log("  ✅  Notifikasi selesai.\n");

  // ── Print summary ──
  console.log("╔═════════════════════════════════════════════════════════════════════════════════════════════╗");
  console.log("║                              RINGKASAN PASIEN DEMO MEDICONNECT                            ║");
  console.log("╠═════════════════════════════════════════════════════════════════════════════════════════════╣");
  console.log("║  EMAIL                               │  PASSWORD       │  APPT  │  DOCS  │  NOTIF(unread) ║");
  console.log("╠═════════════════════════════════════════════════════════════════════════════════════════════╣");

  for (const pr of patientRecords) {
    const user = await User.findById(pr.user._id);
    const apptCount = await Appointment.countDocuments({ userId: pr.user._id });
    const docCount = user ? user.documents.length : 0;
    const notifCount = user ? user.notification.length : 0;
    const line = `║  ${pr.email.padEnd(37)} │  ${pr.password.padEnd(15)} │  ${String(apptCount).padStart(4)}  │  ${String(docCount).padStart(4)}  │  ${String(notifCount).padStart(4)}         ║`;
    console.log(line);
  }

  console.log("╚═════════════════════════════════════════════════════════════════════════════════════════════╝");
  console.log(`\n✅  Seeding pasien selesai! ${patientRecords.length} pasien, ${totalAppointments} appointment baru.\n`);

  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌  Seed error:", err);
  process.exit(1);
});
