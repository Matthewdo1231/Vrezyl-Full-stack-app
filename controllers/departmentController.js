const db = require("../data/db");

exports.getDepartments = (req, res) => {
  res.json(db.departments);
};