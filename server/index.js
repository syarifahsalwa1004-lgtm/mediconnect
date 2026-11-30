require("dotenv").config();

const connectToDB = require("./config/connectToDB");

if (!process.env.JWT_KEY || !process.env.MONGO_URI) {
  console.error("Missing JWT_KEY or MONGO_URI. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const app = require("./app");
const PORT = process.env.PORT || 8001;

connectToDB().then(() => {
  app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
});
