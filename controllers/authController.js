const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../data/db");

const SECRET = "supersecretkey123";

exports.register = async (req, res) => {
  const { firstName, lastName, email, password } = req.body;

  const existing = db.accounts.find(a => a.email === email);
  if (existing) return res.status(400).json({ error: "Email already exists" });

  const hashed = await bcrypt.hash(password, 10);

  const user = {
    firstName,
    lastName,
    email,
    password: hashed,
    role: "User",
    verified: true
  };

  db.accounts.push(user);

  const token = jwt.sign({ email: user.email, role: user.role }, SECRET, { expiresIn: "1h" });

  res.json({ token, user });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  const user = db.accounts.find(a => a.email === email);
  if (!user) return res.status(400).json({ error: "Invalid credentials" });

  const match = await bcrypt.compare(password, user.password);

  if (!match) return res.status(400).json({ error: "Invalid credentials" });

  const token = jwt.sign({ email: user.email, role: user.role }, SECRET, { expiresIn: "1h" });

  res.json({ token, user });
};

exports.verifyToken = (req, res) => {
  const user = db.accounts.find(a => a.email === req.user.email);
  res.json(user);
};