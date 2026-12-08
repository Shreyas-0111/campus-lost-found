const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
const sign = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, staffCode } = req.body;
    if (!name || !email || !password || password.length < 6)
      return res.status(400).json({ error: "Name, email and a password of 6+ characters are required" });
    if (await User.findOne({ email: email.toLowerCase() }))
      return res.status(409).json({ error: "That email is already registered" });

    let role = "student";
    if (staffCode) {
      if (staffCode !== process.env.STAFF_SIGNUP_CODE)
        return res.status(403).json({ error: "Staff code is incorrect" });
      role = "staff";
    }
    const user = await User.create({ name, email, role, passwordHash: await bcrypt.hash(password, 10) });
    res.status(201).json({ token: sign(user), user: publicUser(user) });
  } catch (e) {
    next(e);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const user = await User.findOne({ email: (req.body.email || "").toLowerCase() });
    if (!user || !(await bcrypt.compare(req.body.password || "", user.passwordHash)))
      return res.status(401).json({ error: "Email or password is incorrect" });
    res.json({ token: sign(user), user: publicUser(user) });
  } catch (e) {
    next(e);
  }
});

router.get("/me", requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

module.exports = router;
