// Seeds 1 admin, 25 Indonesian doctors (3 pending), 40 patients, and 120 appointments
// with realistic status distribution: 40% completed, 25% approved, 15% pending, 10% cancelled, 10% rejected.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const connectToDB = require("./config/connectToDB");
const User = require("./schemas/userModel");
const Doctor = require("./schemas/docModel");
const Appointment = require("./schemas/appointmentModel");
const { UPLOAD_DIR } = require("./middlewares/upload");
const { buildSlots, buildSlotBounds, formatDateStr, nowInTz, parseDateUTC } = require("./utils/slots");

const TZ = process.env.APP_TIMEZONE || "Asia/Jakarta";
const DEMO_PASSWORD = "Demo@12345";

const CITIES = ["Jakarta", "Bandung", "Surabaya", "Yogyakarta", "Medan"];

const SPECIALIZATIONS = [
  { name: "Penyakit Dalam", icon: "heart-pulse" },
  { name: "Anak", icon: "baby" },
  { name: "Jantung", icon: "activity" },
  { name: "THT", icon: "ear" },
  { name: "Ortopedi", icon: "bone" },
  { name: "Dokter Umum", icon: "stethoscope" },
  { name: "Kulit & Kelamin", icon: "sparkles" },
  { name: "Mata", icon: "eye" },
  { name: "Saraf", icon: "brain" },
  { name: "Kandungan", icon: "heart-handshake" },
];

const DOCTORS_SEED = [
  { fullName: "Anita Kusuma", email: "anita@mediconnect.com", specIdx: 5, cityIdx: 0, exp: 9, fees: 150000, start: "08:00", end: "14:00" },
  { fullName: "Hendra Wijaya", email: "hendra@mediconnect.com", specIdx: 0, cityIdx: 0, exp: 12, fees: 250000, start: "09:00", end: "16:00" },
  { fullName: "Siti Rahmawati", email: "siti.rahma@mediconnect.com", specIdx: 1, cityIdx: 0, exp: 8, fees: 200000, start: "08:30", end: "15:00" },
  { fullName: "Bambang Pratama", email: "bambang@mediconnect.com", specIdx: 2, cityIdx: 0, exp: 15, fees: 350000, start: "10:00", end: "17:00" },
  { fullName: "Dewi Anggraini", email: "dewi.anggraini@mediconnect.com", specIdx: 6, cityIdx: 0, exp: 7, fees: 220000, start: "09:00", end: "16:00" },

  { fullName: "Rizky Maulana", email: "rizky.maulana@mediconnect.com", specIdx: 3, cityIdx: 1, exp: 6, fees: 180000, start: "08:00", end: "14:30" },
  { fullName: "Nadia Putri", email: "nadia.putri@mediconnect.com", specIdx: 9, cityIdx: 1, exp: 11, fees: 280000, start: "09:00", end: "16:00" },
  { fullName: "Fajar Nugroho", email: "fajar.nugroho@mediconnect.com", specIdx: 4, cityIdx: 1, exp: 10, fees: 300000, start: "10:00", end: "17:00" },
  { fullName: "Lestari Wulandari", email: "lestari@mediconnect.com", specIdx: 7, cityIdx: 1, exp: 9, fees: 210000, start: "08:30", end: "15:00" },
  { fullName: "Bagus Setiawan", email: "bagus.setiawan@mediconnect.com", specIdx: 5, cityIdx: 1, exp: 5, fees: 120000, start: "08:00", end: "16:00" },

  { fullName: "Agus Santoso", email: "agus.santoso@mediconnect.com", specIdx: 0, cityIdx: 2, exp: 14, fees: 260000, start: "09:00", end: "16:00" },
  { fullName: "Maya Sari", email: "maya.sari@mediconnect.com", specIdx: 1, cityIdx: 2, exp: 7, fees: 190000, start: "08:00", end: "14:00" },
  { fullName: "Dimas Kurniawan", email: "dimas.kurniawan@mediconnect.com", specIdx: 8, cityIdx: 2, exp: 13, fees: 320000, start: "09:30", end: "16:30" },
  { fullName: "Ratna Permata", email: "ratna.permata@mediconnect.com", specIdx: 6, cityIdx: 2, exp: 6, fees: 215000, start: "10:00", end: "17:00" },
  { fullName: "Eko Prasetyo", email: "eko.prasetyo@mediconnect.com", specIdx: 2, cityIdx: 2, exp: 16, fees: 340000, start: "08:30", end: "15:00" },

  { fullName: "Sri Mulyani", email: "sri.mulyani@mediconnect.com", specIdx: 5, cityIdx: 3, exp: 8, fees: 125000, start: "08:00", end: "15:00" },
  { fullName: "Arif Hidayat", email: "arif.hidayat@mediconnect.com", specIdx: 4, cityIdx: 3, exp: 11, fees: 275000, start: "09:00", end: "16:00" },
  { fullName: "Yuni Kartika", email: "yuni.kartika@mediconnect.com", specIdx: 9, cityIdx: 3, exp: 10, fees: 260000, start: "09:00", end: "15:30" },
  { fullName: "Galih Wibowo", email: "galih.wibowo@mediconnect.com", specIdx: 7, cityIdx: 3, exp: 7, fees: 195000, start: "08:30", end: "14:30" },
  { fullName: "Intan Cahyani", email: "intan.cahyani@mediconnect.com", specIdx: 3, cityIdx: 3, exp: 6, fees: 175000, start: "10:00", end: "17:00" },

  { fullName: "Reza Nasution", email: "reza.nasution@mediconnect.com", specIdx: 0, cityIdx: 4, exp: 12, fees: 240000, start: "08:30", end: "15:30" },
  { fullName: "Putri Siregar", email: "putri.siregar@mediconnect.com", specIdx: 1, cityIdx: 4, exp: 9, fees: 195000, start: "09:00", end: "16:00" },
  // 3 dokter berstatus pending
  { fullName: "Taufik Harahap", email: "taufik.harahap@mediconnect.com", specIdx: 8, cityIdx: 4, exp: 8, fees: 280000, start: "09:00", end: "16:00", status: "pending" },
  { fullName: "Melati Simanjuntak", email: "melati.s@mediconnect.com", specIdx: 6, cityIdx: 4, exp: 5, fees: 200000, start: "10:00", end: "17:00", status: "pending" },
  { fullName: "Yoga Ramadhan", email: "yoga.ramadhan@mediconnect.com", specIdx: 2, cityIdx: 1, exp: 7, fees: 290000, start: "08:30", end: "15:00", status: "pending" },
];

const PATIENT_NAMES = [
  "Budi Santoso", "Rina Amelia", "Dodi Firmansyah", "Sari Puspita", "Andi Saputra",
  "Wulan Dari", "Hadi Kusumo", "Nia Kurnia", "Rudi Hartono", "Lina Marlina",
  "Tono Sudrajat", "Fitri Handayani", "Ilham Akbar", "Ayu Lestari", "Bayu Segara",
  "Citra Dewi", "Dian Permana", "Eka Putri", "Farhan Hakim", "Gita Savitri",
  "Hendrik Gunawan", "Indah Pratiwi", "Joko Susilo", "Kartika Sari", "Lukman Hakim",
  "Mira Azhari", "Nanda Pratama", "Oki Setiana", "Pandu Winata", "Qori Aulia",
  "Rafi Ahmad", "Sinta Bella", "Teguh Karya", "Umi Kalsum", "Vina Panduwinata",
  "Wahyu Nugraha", "Xena Larasati", "Yusuf Mansur", "Zahra Amalia", "Zaki Mubarak",
];

const COMPLAINTS = [
  "Demam dan batuk sudah 3 hari",
  "Kontrol tekanan darah rutin",
  "Nyeri punggung bawah saat beraktivitas",
  "Sakit kepala sebelah dan pusing berputar",
  "Konsultasi hasil laboratorium terakhir",
  "Gatal dan ruam kemerahan di kulit lengan",
  "Telinga kanan terasa penuh dan berdengung",
  "Pemeriksaan mata buram jarak jauh",
  "Imunisasi dan pemeriksaan tumbuh kembang anak",
  "Nyeri dada ringan setelah olahraga",
];

const DIAGNOSES = [
  "ISPA ringan (Infeksi Saluran Pernapasan Akut)",
  "Hipertensi terkontrol derajat 1",
  "Myalgia lumbal ringan",
  "Migrain tanpa aura",
  "Dermatitis kontak alergi",
  "Otitis eksterna ringan",
  "Miopia ringan",
  "Gastritis akut",
];

const PRESCRIPTIONS = [
  "Paracetamol 500mg 3x1, Vitamin C 500mg 1x1",
  "Amlodipine 5mg 1x1 pagi hari",
  "Ibuprofen 400mg 2x1 sesudah makan, Eperisone 50mg 2x1",
  "Cetirizine 10mg 1x1 malam, Krim Hydrocortisone 1% oles tipis",
  "Omeprazole 20mg 1x1 sebelum makan, Antasida sirup 3x1",
];

const ADVICES = [
  "Perbanyak istirahat, minum air putih minimal 2 liter/hari, kontrol bila keluhan berlanjut.",
  "Kurangi asupan garam dan lakukan olahraga ringan 30 menit setiap hari.",
  "Hindari mengangkat beban berat selama 1 minggu dan kompres hangat area nyeri.",
  "Hindari pemicu alergi dan gunakan obat sesuai anjuran selama 5 hari.",
];

const REVIEW_COMMENTS = [
  "Dokter sangat ramah, penjelasannya mudah dipahami.",
  "Pelayanan tepat waktu dan pemeriksaan sangat teliti.",
  "Sangat membantu, obat yang diresepkan langsung cocok.",
  "Klinik bersih, dokter sabar mendengarkan keluhan.",
  "Konsultasi nyaman dan informatif.",
];

// Write a small valid PDF file for mock doctor license or sample patient medical doc
function createMinimalPdf(filename, title, subtitle) {
  const safeText = (s) => String(s).replace(/[()\\]/g, "");
  const stream = `BT /F1 16 Tf 50 740 Td (${safeText(title)}) Tj /F1 11 Tf 0 -28 Td (${safeText(subtitle)}) Tj 0 -22 Td (Dokumen Terverifikasi - MediConnect Indonesia) Tj ET`;
  const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${stream.length} >> stream
${stream}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000380 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
450
%%EOF`;
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), pdf);
  return fs.statSync(path.join(UPLOAD_DIR, filename)).size;
}

function addDaysStr(baseDateStr, offsetDays) {
  const d = parseDateUTC(baseDateStr);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return formatDateStr(d);
}

async function run() {
  await connectToDB();
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  await Promise.all([
    Appointment.deleteMany({}),
    Doctor.deleteMany({}),
    User.deleteMany({}),
  ]);

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@mediconnect.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@12345";
  const [adminHash, demoHash] = await Promise.all([
    bcrypt.hash(adminPassword, 10),
    bcrypt.hash(DEMO_PASSWORD, 10),
  ]);

  // 1. Admin
  const admin = await User.create({
    fullName: "Admin MediConnect",
    email: adminEmail,
    phone: "08110000000",
    password: adminHash,
    type: "admin",
    isdoctor: false,
  });

  // 2. 40 Pasien
  const patientPayload = PATIENT_NAMES.map((name, idx) => ({
    fullName: name,
    email: idx === 0 ? "patient@mediconnect.com" : `pasien${String(idx + 1).padStart(2, "0")}@mediconnect.com`,
    phone: `0812${String(10000000 + idx * 12345).slice(0, 8)}`,
    password: demoHash,
    type: "user",
    isdoctor: false,
  }));
  const patients = await User.insertMany(patientPayload);

  // 3. 25 Dokter (22 approved, 3 pending)
  const approvedDoctors = [];
  let pendingCount = 0;

  for (let i = 0; i < DOCTORS_SEED.length; i += 1) {
    const d = DOCTORS_SEED[i];
    const spec = SPECIALIZATIONS[d.specIdx];
    const city = CITIES[d.cityIdx];
    const status = d.status || "approved";
    if (status === "pending") pendingCount += 1;

    const docUser = await User.create({
      fullName: d.fullName,
      email: d.email,
      phone: `0813${String(20000000 + i * 54321).slice(0, 8)}`,
      password: demoHash,
      type: "user",
      isdoctor: status === "approved",
    });

    const licenseNumber = `STR-3174${String(20260001 + i)}`;
    const licenseFilename = `seed-license-${i + 1}.pdf`;
    const licenseSize = createMinimalPdf(
      licenseFilename,
      `Surat Tanda Registrasi - Dr. ${d.fullName}`,
      `Nomor STR: ${licenseNumber} | Spesialis: ${spec.name} | Kota: ${city}`
    );

    const doctor = await Doctor.create({
      userId: docUser._id,
      fullName: d.fullName,
      email: d.email,
      phone: docUser.phone,
      address: `Klinik Sehat ${city} No. ${10 + i}, ${city}`,
      city,
      specialization: spec.name,
      specialtyIcon: spec.icon,
      bio: `Dokter ${spec.name} berpengalaman ${d.exp} tahun di ${city} dengan pendekatan komunikatif dan berbasis bukti medis.`,
      experience: d.exp,
      fees: d.fees,
      licenseNumber,
      licenseFile: {
        originalName: `STR-${d.fullName.replace(/\s+/g, "_")}.pdf`,
        filename: licenseFilename,
        mimetype: "application/pdf",
        size: licenseSize,
      },
      status,
      verifiedBy: status === "approved" ? admin._id : null,
      verifiedAt: status === "approved" ? new Date() : null,
      timings: { start: d.start, end: d.end },
      slotMinutes: 30,
    });
    doctor.licenseFileUrl = `/api/doctor/${doctor._id}/license`;
    await doctor.save();

    if (status === "approved") approvedDoctors.push(doctor);
  }

  // 4. 120 Appointments: 48 completed (40%), 30 approved (25%), 18 pending (15%), 12 cancelled (10%), 12 rejected (10%)
  const statusTargets = [
    ...Array(48).fill("completed"),
    ...Array(30).fill("approved"),
    ...Array(18).fill("pending"),
    ...Array(12).fill("cancelled"),
    ...Array(12).fill("rejected"),
  ];

  const todayStr = nowInTz(TZ).date;
  const usedActiveKeys = new Set();
  const appointmentsToInsert = [];

  for (let i = 0; i < statusTargets.length; i += 1) {
    const status = statusTargets[i];
    const doctor = approvedDoctors[i % approvedDoctors.length];
    // Give demo patient (patients[0]) several appointments across statuses so UI looks rich
    const patient = i < 16 ? patients[0] : patients[(i * 7) % patients.length];
    const slots = buildSlots(doctor.timings.start, doctor.timings.end, doctor.slotMinutes);

    let dayOffset;
    if (status === "completed") {
      dayOffset = -((i % 28) + 1); // last 28 days
    } else if (status === "approved") {
      dayOffset = (i % 6) + 1; // next 1..6 days (always future!)
    } else if (status === "pending") {
      dayOffset = (i % 5) + 1;
    } else {
      dayOffset = -((i % 20) + 1);
    }

    let dateStr = addDaysStr(todayStr, dayOffset);
    let slotIdx = (i * 3) % slots.length;
    let time = slots[slotIdx];
    let key = `${doctor._id}_${dateStr}_${time}`;

    // Ensure uniqueness for blocking statuses (pending, approved, completed)
    if (["pending", "approved", "completed"].includes(status)) {
      let guard = 0;
      while (usedActiveKeys.has(key) && guard < 100) {
        slotIdx = (slotIdx + 1) % slots.length;
        if (slotIdx === 0) {
          dayOffset += status === "completed" ? -1 : 1;
          dateStr = addDaysStr(todayStr, dayOffset);
        }
        time = slots[slotIdx];
        key = `${doctor._id}_${dateStr}_${time}`;
        guard += 1;
      }
      usedActiveKeys.add(key);
    }

    const bounds = buildSlotBounds(dateStr, time, doctor.slotMinutes, TZ);
    const complaint = COMPLAINTS[i % COMPLAINTS.length];

    let visitNote;
    let notes = "";
    let review;
    if (status === "completed") {
      const diag = DIAGNOSES[i % DIAGNOSES.length];
      const rx = PRESCRIPTIONS[i % PRESCRIPTIONS.length];
      const adv = ADVICES[i % ADVICES.length];
      const followUp = new Date(parseDateUTC(dateStr).getTime() + 14 * 24 * 60 * 60 * 1000);
      visitNote = { diagnosis: diag, prescription: rx, advice: adv, followUpDate: followUp };
      notes = `${diag} — ${adv}`;

      if (i % 5 !== 0) {
        review = {
          rating: i % 4 === 0 ? 4 : 5,
          comment: REVIEW_COMMENTS[i % REVIEW_COMMENTS.length],
          createdAt: bounds.slotEnd,
        };
      }
    }

    let docObj;
    if (patient._id.equals(patients[0]._id) && i < 4) {
      const fname = `seed-lab-${i + 1}.pdf`;
      const fsize = createMinimalPdf(
        fname,
        `Hasil Pemeriksaan Medis - ${patient.fullName}`,
        `Tanggal: ${dateStr} | Keluhan: ${complaint}`
      );
      docObj = {
        originalName: `Hasil_Lab_${dateStr}.pdf`,
        filename: fname,
        mimetype: "application/pdf",
        size: fsize,
      };
    }

    appointmentsToInsert.push({
      userId: patient._id,
      doctorId: doctor._id,
      userInfo: { fullName: patient.fullName, email: patient.email, phone: patient.phone },
      doctorInfo: {
        fullName: doctor.fullName,
        specialization: doctor.specialization,
        specialtyIcon: doctor.specialtyIcon,
        phone: doctor.phone,
        address: doctor.address,
        city: doctor.city,
        fees: doctor.fees,
      },
      date: parseDateUTC(dateStr),
      time,
      slotStart: bounds.slotStart,
      slotEnd: bounds.slotEnd,
      complaint,
      reason: complaint,
      document: docObj,
      status,
      visitNote,
      notes,
      review,
    });
  }

  const insertedAppts = await Appointment.insertMany(appointmentsToInsert);

  // Sync user documents & notifications for demo patient and admin
  const patientDocs = insertedAppts
    .filter((a) => a.userId.equals(patients[0]._id) && a.document?.filename)
    .map((a) => ({ ...a.document.toObject(), appointmentId: a._id, uploadedAt: new Date() }));

  await User.updateOne(
    { _id: patients[0]._id },
    {
      $set: {
        documents: patientDocs,
        notification: [
          {
            type: "appointment-approved",
            message: "Janji temu Anda telah disetujui oleh dokter. Cek jadwal di halaman Janji Temu Saya.",
            onClickPath: "/user/appointments",
            createdAt: new Date(),
          },
        ],
      },
    }
  );

  await User.updateOne(
    { _id: admin._id },
    {
      $set: {
        notification: [
          {
            type: "apply-doctor-request",
            message: `${pendingCount} pengajuan verifikasi dokter menunggu tinjauan Anda.`,
            onClickPath: "/admin/doctors",
            createdAt: new Date(),
          },
        ],
      },
    }
  );

  // Recompute doctor ratingAvg & ratingCount from reviews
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

  await Doctor.syncIndexes();
  await Appointment.syncIndexes();

  console.log(`Seed selesai!`);
  console.log(`- Admin: 1 (${adminEmail})`);
  console.log(`- Dokter: ${DOCTORS_SEED.length} (${approvedDoctors.length} approved, ${pendingCount} pending)`);
  console.log(`- Pasien: ${patients.length} (demo: patient@mediconnect.com)`);
  console.log(`- Janji temu: ${insertedAppts.length} (48 completed, 30 approved, 18 pending, 12 cancelled, 12 rejected)`);
  console.log(`- Password demo: ${DEMO_PASSWORD}`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
