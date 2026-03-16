const express = require("express");
const router = express.Router();
const departmentController = require("../controllers/departmentController");
const { authenticateToken } = require("../middleware/authMiddleware");

router.get("/departments", authenticateToken, departmentController.getDepartments);

module.exports = router;