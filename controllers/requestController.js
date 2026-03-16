const db = require("../data/db");

exports.getRequests = (req, res) => {
  const userRequests = db.requests.filter(r => r.employeeEmail === req.user.email);
  res.json(userRequests);
};

exports.createRequest = (req, res) => {
  const { type, items } = req.body;

  if (!type || !items || !Array.isArray(items)) {
    return res.status(400).json({ error: "Invalid request data" });
  }

  const newRequest = {
    type,
    items,
    status: "Pending",
    date: new Date().toLocaleDateString(),
    employeeEmail: req.user.email
  };

  db.requests.push(newRequest);

  res.json({ success: true, request: newRequest });
};