const { z } = require("zod");
const { fail } = require("../utils/http");

const validate = (schema, source = "body") => (req, res, next) => {
  const parsed = schema.safeParse(req[source]);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return fail(res, 400, first?.message || "Data yang dikirim tidak valid");
  }
  req[source] = parsed.data;
  next();
};

const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format waktu harus HH:mm");
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD");

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter").max(100),
  email: z.string().trim().toLowerCase().email("Alamat email tidak valid"),
  phone: z.string().trim().min(6, "Nomor telepon tidak valid").max(25),
  password: z.string().min(6, "Kata sandi minimal 6 karakter").max(128),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Alamat email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

const applyDoctorSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap wajib diisi").max(100),
  email: z.string().trim().toLowerCase().email("Alamat email tidak valid"),
  phone: z.string().trim().min(6, "Nomor telepon wajib diisi").max(25),
  address: z.string().trim().min(2, "Alamat klinik wajib diisi").max(200),
  city: z.string().trim().max(80).optional().default(""),
  specialization: z.string().trim().min(2, "Spesialisasi wajib diisi").max(80),
  specialtyIcon: z.string().trim().max(40).optional().default("stethoscope"),
  bio: z.string().trim().max(1500).optional().default(""),
  experience: z.coerce.number().int().min(0, "Pengalaman tidak valid").max(80),
  fees: z.coerce.number().min(0, "Biaya konsultasi tidak valid"),
  licenseNumber: z.string().trim().max(80).optional().default(""),
  timings: z.object({
    start: timeString,
    end: timeString,
  }),
});

const updateDoctorProfileSchema = z.object({
  phone: z.string().trim().min(6).max(25).optional(),
  address: z.string().trim().min(2).max(200).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  specialization: z.string().trim().min(2).max(80).optional(),
  specialtyIcon: z.string().trim().max(40).optional(),
  bio: z.string().trim().max(1500).optional(),
  experience: z.coerce.number().int().min(0).max(80).optional(),
  fees: z.coerce.number().min(0).optional(),
  licenseNumber: z.string().trim().max(80).optional(),
  slotMinutes: z.coerce.number().refine((v) => [15, 20, 30, 45, 60].includes(v), "Durasi slot tidak valid").optional(),
  timings: z
    .object({
      start: timeString,
      end: timeString,
    })
    .optional(),
});

const rescheduleSchema = z.object({
  date: dateString,
  time: timeString,
});

const visitNoteObjectSchema = z.object({
  diagnosis: z.string().trim().max(1000).optional().default(""),
  prescription: z.string().trim().max(1000).optional().default(""),
  advice: z.string().trim().max(2000).optional().default(""),
  followUpDate: z
    .union([dateString, z.string().datetime(), z.literal(""), z.null()])
    .optional()
    .nullable(),
});

const doctorStatusSchema = z.object({
  appointmentId: z.string().trim().min(1, "ID janji temu wajib diisi"),
  status: z.enum(["approved", "rejected", "completed"]),
  notes: z.string().trim().max(2000).optional(),
  visitNote: visitNoteObjectSchema.optional(),
});

const visitNoteUpdateSchema = z.object({
  appointmentId: z.string().trim().min(1, "ID janji temu wajib diisi"),
  notes: z.string().trim().max(2000).optional(),
  visitNote: visitNoteObjectSchema.optional(),
});

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Rating minimal 1").max(5, "Rating maksimal 5"),
  comment: z.string().trim().max(1000).optional().default(""),
});

const adminDoctorStatusSchema = z.object({
  status: z.enum(["approved", "rejected"]),
});

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  applyDoctorSchema,
  updateDoctorProfileSchema,
  rescheduleSchema,
  doctorStatusSchema,
  visitNoteUpdateSchema,
  reviewSchema,
  adminDoctorStatusSchema,
};
