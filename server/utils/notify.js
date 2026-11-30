const User = require("../schemas/userModel");

const entry = (type, message, onClickPath) => ({
  type,
  message,
  onClickPath,
  createdAt: new Date(),
});

// Push an unread notification to one user
const notify = (userId, type, message, onClickPath = "/") =>
  User.updateOne({ _id: userId }, { $push: { notification: entry(type, message, onClickPath) } });

// Push an unread notification to every admin
const notifyAdmins = (type, message, onClickPath = "/admin") =>
  User.updateMany({ type: "admin" }, { $push: { notification: entry(type, message, onClickPath) } });

module.exports = { notify, notifyAdmins };
