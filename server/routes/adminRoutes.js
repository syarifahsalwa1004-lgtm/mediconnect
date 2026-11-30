const express = require("express");
const { auth, requireRole } = require("../middlewares/authMiddleware");
const { requireAdminLevel } = require("../middlewares/requireAdminLevel");
const { validate, adminDoctorStatusSchema } = require("../middlewares/validate");
const c = require("../controllers/adminC");
const doctorC = require("../controllers/doctorC");

const router = express.Router();

// Admins only (RBAC)
router.use(auth, requireRole("admin"));

// Stats: super + support can view
router.get("/stats", requireAdminLevel("super", "support"), c.getStats);

// Users list: super + support
router.get("/users", requireAdminLevel("super", "support"), c.getAllUsers);

// Doctors list: all admin levels can view
router.get("/doctors", requireAdminLevel("super", "verifikator", "support"), c.getAllDoctors);

// License preview: super + verifikator
router.get("/doctors/:id/license", requireAdminLevel("super", "verifikator"), doctorC.downloadLicense);

// Approve/reject doctor: super + verifikator only (support cannot)
router.patch(
  "/doctors/:id/status",
  requireAdminLevel("super", "verifikator"),
  validate(adminDoctorStatusSchema),
  c.setDoctorStatus
);

// Appointments: super + support
router.get("/appointments", requireAdminLevel("super", "support"), c.getAllAppointments);

module.exports = router;
