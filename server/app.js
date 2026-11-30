const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const multer = require("multer");

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((s) => s.trim()),
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => res.json({ success: true, message: "MediConnect API is running" }));

app.use("/api/user", require("./routes/userRoutes"));
app.use("/api/doctor", require("./routes/doctorRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));

app.use((req, res) => res.status(404).json({ success: false, message: "Rute tidak ditemukan" }));

// Error handler must come AFTER the routes
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message = err.code === "LIMIT_FILE_SIZE" ? "Ukuran file terlalu besar (maksimal 5 MB)" : err.message;
    return res.status(400).json({ success: false, message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: "Data duplikat atau slot waktu sudah terisi" });
  }
  if (err.name === "ValidationError") {
    const message = Object.values(err.errors).map((e) => e.message).join(", ");
    return res.status(400).json({ success: false, message });
  }
  if (err.name === "CastError") return res.status(400).json({ success: false, message: "ID tidak valid" });
  if (err.type === "entity.parse.failed") return res.status(400).json({ success: false, message: "Format JSON tidak valid" });
  if (err.status && err.status < 500) return res.status(err.status).json({ success: false, message: err.message });

  console.error(err);
  return res.status(500).json({ success: false, message: "Terjadi kesalahan pada server" });
});

module.exports = app;
