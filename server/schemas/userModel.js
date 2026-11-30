const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  type: { type: String, default: "info" },
  message: { type: String, required: true },
  onClickPath: { type: String, default: "/" },
  createdAt: { type: Date, default: Date.now },
});

const userDocumentSchema = new mongoose.Schema({
  originalName: { type: String, required: true },
  filename: { type: String, required: true },
  mimetype: { type: String, required: true },
  size: { type: Number, required: true },
  appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", default: null },
  uploadedAt: { type: Date, default: Date.now },
});

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, default: "" },
    phone: { type: String, default: "" },
    relation: { type: String, default: "" },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: [true, "Full name is required"], trim: true },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, select: false },
    phone: { type: String, required: [true, "Phone is required"], trim: true },
    // "user" = patient, "admin" = platform admin. Doctors are users with isdoctor=true.
    type: { type: String, enum: ["user", "admin"], default: "user" },
    // Admin level: "super" | "verifikator" | "support" (only for type=admin)
    adminLevel: {
      type: String,
      enum: ["super", "verifikator", "support"],
      default: undefined,
    },
    isdoctor: { type: Boolean, default: false },
    // Extended patient profile (all optional, backward compatible)
    birthDate: { type: Date, default: null },
    gender: { type: String, enum: ["male", "female", ""], default: "" },
    city: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    bloodType: { type: String, trim: true, default: "" },
    allergies: { type: [String], default: [] },
    chronicConditions: { type: [String], default: [] },
    emergencyContact: { type: emergencyContactSchema, default: undefined },
    notification: { type: [notificationSchema], default: [] },
    seennotification: { type: [notificationSchema], default: [] },
    documents: { type: [userDocumentSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
