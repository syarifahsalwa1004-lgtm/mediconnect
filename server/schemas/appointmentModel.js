const mongoose = require("mongoose");

const visitNoteSchema = new mongoose.Schema(
  {
    diagnosis: { type: String, default: "", maxlength: 1000 },
    prescription: { type: String, default: "", maxlength: 1000 },
    advice: { type: String, default: "", maxlength: 2000 },
    followUpDate: { type: Date, default: null },
  },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
  {
    rating: { type: Number, min: 1, max: 5 },
    comment: { type: String, default: "", maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const appointmentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true, index: true },
    // Snapshots so history stays readable even if profiles change later
    userInfo: {
      fullName: String,
      email: String,
      phone: String,
    },
    doctorInfo: {
      fullName: String,
      specialization: String,
      specialtyIcon: String,
      phone: String,
      address: String,
      city: String,
      fees: Number,
    },
    // Date at UTC midnight representing the appointment calendar day
    date: { type: Date, required: true },
    // Wall-clock start string "HH:mm" retained for backward compatibility
    time: { type: String, required: true },
    slotStart: { type: Date, required: true },
    slotEnd: { type: Date, required: true },
    complaint: { type: String, default: "", maxlength: 500 },
    // Legacy alias kept synced with complaint
    reason: { type: String, default: "", maxlength: 500 },
    document: {
      originalName: String,
      filename: String,
      mimetype: String,
      size: Number,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "completed", "cancelled"],
      default: "pending",
    },
    visitNote: { type: visitNoteSchema, default: undefined },
    // Legacy summary string kept synced for backward compatibility
    notes: { type: String, default: "", maxlength: 2000 },
    review: { type: reviewSchema, default: undefined },
  },
  { timestamps: true }
);

appointmentSchema.index({ date: 1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ doctorId: 1, date: 1, time: 1 });
appointmentSchema.index(
  { doctorId: 1, slotStart: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["pending", "approved", "completed"] },
      slotStart: { $type: "date" },
    },
  }
);

module.exports = mongoose.model("Appointment", appointmentSchema);
