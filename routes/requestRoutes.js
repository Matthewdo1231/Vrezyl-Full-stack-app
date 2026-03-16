const express = require("express");
const router = express.Router();

const requestController = require("../controllers/requestController");
const { authenticateToken } = require("../middleware/authMiddleware");

router.get("/requests", authenticateToken, requestController.getRequests);
router.post("/requests", authenticateToken, requestController.createRequest);

module.exports = router;