const nodemailer = require("nodemailer");

let cachedTransporter = null;

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const isSmtp = process.env.MAIL_MODE === "smtp" && process.env.SMTP_HOST;
  if (isSmtp) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  } else {
    cachedTransporter = nodemailer.createTransport({ jsonTransport: true });
  }
  return cachedTransporter;
}

async function sendStatusEmail({ to, subject, text, html }) {
  if (!to) return;
  try {
    const transporter = getTransporter();
    const from = process.env.MAIL_FROM || "MediConnect <no-reply@mediconnect.local>";
    const info = await transporter.sendMail({ from, to, subject, text, html });
    if (process.env.MAIL_MODE !== "smtp" && process.env.NODE_ENV !== "test") {
      console.log(`[MAIL MOCK] To: ${to} | Subject: ${subject} | MessageId: ${info.messageId}`);
    }
  } catch (err) {
    console.warn(`Email notification skipped (${to}): ${err.message}`);
  }
}

module.exports = { sendStatusEmail };
