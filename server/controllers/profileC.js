const User = require("../schemas/userModel");
const { fail, ok, asyncHandler } = require("../utils/http");

// Whitelist of fields patients can read/update on their own profile
const ALLOWED_FIELDS = [
  "fullName",
  "phone",
  "birthDate",
  "gender",
  "city",
  "address",
  "bloodType",
  "allergies",
  "chronicConditions",
  "emergencyContact",
];

// GET /api/user/profile
const getProfile = asyncHandler(async (req, res) => {
  const user = req.user;
  const profile = {};
  for (const field of ALLOWED_FIELDS) {
    if (user[field] !== undefined) profile[field] = user[field];
  }
  profile.email = user.email; // read-only
  profile._id = user._id;
  return ok(res, "Profil pengguna", profile);
});

// PUT /api/user/profile
const updateProfile = asyncHandler(async (req, res) => {
  const user = req.user;
  const body = req.body;

  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) {
      if (field === "birthDate") {
        const d = new Date(body[field]);
        if (!isNaN(d.getTime())) user[field] = d;
      } else if (field === "allergies" || field === "chronicConditions") {
        if (Array.isArray(body[field])) {
          user[field] = body[field].map(String).filter(Boolean).slice(0, 20);
        }
      } else if (field === "emergencyContact") {
        if (typeof body[field] === "object" && body[field] !== null) {
          user[field] = {
            name: String(body[field].name || "").slice(0, 100),
            phone: String(body[field].phone || "").slice(0, 25),
            relation: String(body[field].relation || "").slice(0, 50),
          };
        }
      } else if (field === "gender") {
        if (["male", "female", ""].includes(body[field])) {
          user[field] = body[field];
        }
      } else {
        user[field] = String(body[field]).trim().slice(0, 200);
      }
    }
  }

  await user.save();

  const profile = {};
  for (const f of ALLOWED_FIELDS) {
    if (user[f] !== undefined) profile[f] = user[f];
  }
  profile.email = user.email;
  profile._id = user._id;

  return ok(res, "Profil berhasil diperbarui", profile);
});

module.exports = { getProfile, updateProfile };
