const db = require("../data/db");
const bcrypt = require("bcryptjs");

// Get all accounts
function getAccounts(req, res) {
  const accounts = db.accounts.map(a => ({
    firstName: a.firstName,
    lastName: a.lastName,
    email: a.email,
    role: a.role,
    verified: a.verified
  }));

  res.json(accounts);
}

// Update account
async function updateAccount(req, res) {
  const emailOriginal = req.params.email;
  const { firstName, lastName, email, password, role, verified } = req.body;

  const account = db.accounts.find(a => a.email === emailOriginal);
  if (!account) return res.status(404).json({ error: "Account not found" });

  account.firstName = firstName;
  account.lastName = lastName;
  account.email = email;
  account.role = role;
  account.verified = !!verified;

  if (password && password.length >= 6) {
    account.password = await bcrypt.hash(password, 10);
  }

  res.json({ success: true, account });
}

// Reset password
async function resetPassword(req, res) {
  const { newPassword } = req.body;

  const account = db.accounts.find(a => a.email === req.params.email);
  if (!account) return res.status(404).json({ error: "Account not found" });

  if (!newPassword || newPassword.length < 6)
    return res.status(400).json({ error: "Password must be at least 6 chars" });

  account.password = await bcrypt.hash(newPassword, 10);

  res.json({ success: true });
}

// Delete account
function deleteAccount(req, res) {
  const index = db.accounts.findIndex(a => a.email === req.params.email);

  if (index === -1)
    return res.status(404).json({ error: "Account not found" });

  db.accounts.splice(index, 1);

  res.json({ success: true });
}

module.exports = {
  getAccounts,
  updateAccount,
  resetPassword,
  deleteAccount
};