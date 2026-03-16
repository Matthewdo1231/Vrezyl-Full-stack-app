const express = require("express");
const router = express.Router();

const employeeController = require("../controllers/employeeController");
const { authenticateToken, requireAdmin } = require("../middleware/authMiddleware");

router.get("/employees", authenticateToken, requireAdmin, employeeController.getEmployees);
router.post("/employees", authenticateToken, requireAdmin, employeeController.createEmployee);
router.delete("/employees/:id", authenticateToken, requireAdmin, employeeController.deleteEmployee);

module.exports = router;