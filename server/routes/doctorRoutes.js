const express = require("express");
const { auth, requireRole } = require("../middlewares/authMiddleware");
const {
  validate,
  updateDoctorProfileSchema,
  doctorStatusSchema,
  visitNoteUpdateSchema,
} = require("../middlewares/validate");
const c = require("../controllers/doctorC");

const router = express.Router();

// Public-to-authenticated slot lookup for a specific doctor
router.get("/:id/slots", auth, requireRole("user", "doctor", "admin"), c.getSlotsByDoctorId);

// Protected license file access (doctor owner or admin only)
router.get("/:id/license", auth, requireRole("doctor", "admin"), c.downloadLicense);

// Approved doctors only
router.use(auth, requireRole("doctor"));

router.get("/dashboard", c.getDashboard);
router.get("/profile", c.getProfile);
router.put("/profile", validate(updateDoctorProfileSchema), c.updateProfile);

router.get("/appointments", c.getAppointments);
router.post("/appointments/status", validate(doctorStatusSchema), c.handleStatus);
router.post("/appointments/notes", validate(visitNoteUpdateSchema), c.updateNotes);

module.exports = router;
