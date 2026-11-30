const jwt = require("jsonwebtoken");
const User = require("../schemas/userModel");
const Doctor = require("../schemas/docModel");
const { fail, asyncHandler } = require("../utils/http");

const roleOf = (user) => (user.type === "admin" ? "admin" : user.isdoctor ? "doctor" : "user");

// Verifies the Bearer token and loads the current user from the database,
// so role changes (e.g. doctor approved) apply immediately.
const auth = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) return fail(res, 401, "Token otorisasi tidak ditemukan");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_KEY);
  } catch {
    return fail(res, 401, "Token tidak valid atau sudah kedaluwarsa");
  }

  const user = await User.findById(payload.id);
  if (!user) return fail(res, 401, "Pengguna tidak ditemukan");

  req.user = user;
  req.userRole = roleOf(user);
  next();
});

// Role-based access control: requireRole("admin" | "doctor" | "user")
const requireRole = (...roles) =>
  asyncHandler(async (req, res, next) => {
    const role = roleOf(req.user);
    if (!roles.includes(role)) {
      return fail(res, 403, "Anda tidak memiliki akses ke sumber daya ini");
    }
    if (role === "doctor") {
      const doctor = await Doctor.findOne({ userId: req.user._id, status: "approved" });
      if (!doctor) return fail(res, 403, "Akun dokter Anda belum disetujui");
      req.doctor = doctor;
    }
    next();
  });

// Legacy alias kept for backward compatibility
const requireDoctor = requireRole("doctor");

module.exports = { auth, requireRole, requireDoctor, roleOf };
