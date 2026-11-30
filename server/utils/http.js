const mongoose = require("mongoose");

// Safely read a trimmed string from untrusted input (ignores objects/arrays)
const str = (v) => (typeof v === "string" ? v.trim() : "");

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isId = (v) => typeof v === "string" && mongoose.isValidObjectId(v);

const fail = (res, status, message) => res.status(status).json({ success: false, message });

const ok = (res, message, data, status = 200) =>
  res.status(status).json({ success: true, message, data });

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Run fn inside a MongoDB transaction when supported (replica set / Atlas);
// falls back gracefully on standalone instances while keeping atomic/unique checks.
async function runInTransaction(fn) {
  let session;
  try {
    session = await mongoose.startSession();
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    const msg = String(err?.message || "");
    if (msg.includes("Transaction numbers are only allowed on a replica set")) {
      return fn(null);
    }
    throw err;
  } finally {
    if (session) await session.endSession();
  }
}

module.exports = { str, escapeRegex, EMAIL_RE, isId, fail, ok, asyncHandler, runInTransaction };
