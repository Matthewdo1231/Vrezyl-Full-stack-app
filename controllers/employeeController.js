const db = require("../data/db");

exports.getEmployees = (req, res) => {
  res.json(db.employees);
};

exports.createEmployee = (req, res) => {
  const { empId, userEmail, position, deptId, hireDate } = req.body;

  if (!empId || !userEmail || !position || !deptId || !hireDate) {
    return res.status(400).json({ error: "All fields required" });
  }

  const exists = db.employees.find(e => e.empId === empId);
  if (exists) return res.status(400).json({ error: "Employee already exists" });

  const employee = { empId, userEmail, position, deptId, hireDate };

  db.employees.push(employee);

  res.json({ success: true, employee });
};

exports.deleteEmployee = (req, res) => {
  const empId = req.params.id;

  const index = db.employees.findIndex(e => e.empId === empId);

  if (index === -1) {
    return res.status(404).json({ error: "Employee not found" });
  }

  db.employees.splice(index, 1);

  res.json({ success: true });
};