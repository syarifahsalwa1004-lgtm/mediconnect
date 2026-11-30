const mongoose = require("mongoose");

const capitalize = (value) =>
  typeof value === "string" && value.length
    ? value.charAt(0).toUpperCase() + value.slice(1)
    : value;

const parseExperience = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, Math.floor(value));
  if (typeof value === "string") {
    const match = value.match(/\d+/);
    if (match) return Math.max(0, parseInt(match[0], 10));
  }
  return 0;
};

const doctorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    fullName: { type: String, required: [true, "Full name is required"], trim: true, set: capitalize },
    email: { type: String, required: [true, "Email is required"], trim: true, lowercase: true },
    phone: { type: String, required: [true, "Phone is required"], trim: true },
    address: { type: String, required: [true, "Address is required"], trim: true },
    city: { type: String, trim: true, default: "" },
    specialization: { type: String, required: [true, "Specialization is required"], trim: true },
    specialtyIcon: { type: String, trim: true, default: "stethoscope" },
    bio: { type: String, trim: true, default: "", maxlength: 1500 },
    experience: {
      type: Number,
      required: [true, "Experience is required"],
      min: 0,
      default: 0,
      set: parseExperience,
    },
    fees: { type: Number, required: [true, "Fees is required"], min: 0 },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    licenseNumber: { type: String, trim: true, default: "" },
    licenseFileUrl: { type: String, trim: true, default: "" },
    licenseFile: {
      originalName: String,
      filename: String,
      mimetype: String,
      size: Number,
    },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    verifiedAt: { type: Date, default: null },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    // Working hours as "HH:mm" strings, e.g. { start: "09:00", end: "17:00" }
    timings: {
      start: { type: String, required: [true, "Start time is required"] },
      end: { type: String, required: [true, "End time is required"] },
    },
    slotMinutes: { type: Number, enum: [15, 20, 30, 45, 60], default: 30 },
  },
  { timestamps: true }
);

doctorSchema.index({ specialization: 1 });
doctorSchema.index({ city: 1 });
doctorSchema.index({ status: 1 });
doctorSchema.index({ status: 1, specialization: 1, city: 1 });

module.exports = mongoose.model("Doctor", doctorSchema);
