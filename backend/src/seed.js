// npm run seed  -> creates a demo staff and student account
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const accounts = [
    { name: "Campus Security", email: "staff@campus.edu", role: "staff" },
    { name: "Demo Student", email: "student@campus.edu", role: "student" },
  ];
  for (const a of accounts) {
    await User.updateOne({ email: a.email }, { ...a, passwordHash: await bcrypt.hash("password123", 10) }, { upsert: true });
  }
  console.log("Seeded: staff@campus.edu and student@campus.edu (password: password123)");
  await mongoose.disconnect();
})();
