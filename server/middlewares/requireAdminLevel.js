const { fail, asyncHandler } = require("../utils/http");

/**
 * Middleware: requireAdminLevel(...levels)
 * Ensures the authenticated user is an admin AND has one of the specified adminLevel values.
 * Must be placed AFTER `auth` and `requireRole("admin")`.
 *
 * Usage:
 *   router.get("/stats", requireAdminLevel("super", "support"), controller.getStats);
 */
const requireAdminLevel = (...levels) =>
  asyncHandler(async (req, res, next) => {
    if (req.user.type !== "admin") {
      return fail(res, 403, "Anda tidak memiliki akses ke sumber daya ini");
    }
    const userLevel = req.user.adminLevel || "super"; // legacy admins default to super
    if (!levels.includes(userLevel)) {
      return fail(
        res,
        403,
        `Level admin "${userLevel}" tidak memiliki akses ke fitur ini`
      );
    }
    next();
  });

module.exports = { requireAdminLevel };
