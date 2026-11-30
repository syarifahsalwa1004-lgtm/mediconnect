const express = require("express");
const rateLimit = require("express-rate-limit");

const { auth, requireRole } = require("../middlewares/authMiddleware");
const { upload } = require("../middlewares/upload");
const {
  validate,
  registerSchema,
  loginSchema,
  rescheduleSchema,
  reviewSchema,
} = require("../middlewares/validate");
const c = require("../controllers/userC");

const router = express.Router();

// Rate limiting on auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Terlalu banyak percobaan, silakan coba lagi nanti" },
});

// Public routes
router.post("/register", authLimiter, validate(registerSchema), c.register);
router.post("/login", authLimiter, validate(loginSchema), c.login);

// Everything below requires a valid JWT
router.use(auth);

// Profile routes (patient self-service)
const profileC = require("../controllers/profileC");
router.get("/profile", requireRole("user", "doctor", "admin"), profileC.getProfile);
router.put("/profile", requireRole("user"), profileC.updateProfile);

// Shared authenticated routes
router.get("/me", requireRole("user", "doctor", "admin"), c.me);
router.get("/appointments/:id/document", requireRole("user", "doctor", "admin"), c.downloadDocument);
router.post("/notifications/read", requireRole("user", "doctor", "admin"), c.markAllRead);
router.delete("/notifications", requireRole("user", "doctor", "admin"), c.deleteReadNotifications);

// Doctor discovery & slot availability
router.get("/doctors", requireRole("user", "doctor", "admin"), c.getDoctors);
router.get("/getalldoctorsu", requireRole("user", "doctor", "admin"), c.getAllDoctorsU);
router.get("/slots", requireRole("user", "doctor", "admin"), c.getSlots);

// Patient-only routes
router.get("/doctor-application", requireRole("user"), c.getMyApplication);
router.post("/apply-doctor", requireRole("user"), upload.single("licenseFile"), c.applyDoctor);

router.get("/documents", requireRole("user"), c.getMyDocuments);
router.post("/appointments", requireRole("user"), upload.single("document"), c.bookAppointment);
router.get("/appointments", requireRole("user"), c.getMyAppointments);
router.patch("/appointments/:id/cancel", requireRole("user"), c.cancelAppointment);
router.patch("/appointments/:id/reschedule", requireRole("user"), validate(rescheduleSchema), c.rescheduleAppointment);
router.post("/appointments/:id/review", requireRole("user"), validate(reviewSchema), c.submitReview);

module.exports = router;
