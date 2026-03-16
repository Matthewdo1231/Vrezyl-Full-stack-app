const express = require("express");
const router = express.Router();

const { authenticateToken, requireAdmin } = require("../middleware/authMiddleware");
const accountController = require("../controllers/accountController");

router.get("/accounts", authenticateToken, requireAdmin, accountController.getAccounts);

router.put("/accounts/:email", authenticateToken, requireAdmin, accountController.updateAccount);

router.post("/accounts/:email/reset-password", authenticateToken, requireAdmin, accountController.resetPassword);

router.delete("/accounts/:email", authenticateToken, requireAdmin, accountController.deleteAccount);

module.exports = router;