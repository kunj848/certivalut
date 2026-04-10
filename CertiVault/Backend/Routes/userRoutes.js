const express = require("express");
const router = express.Router();
const authMiddleware = require("../Middleware/authMiddleware");
const { getMyCertificates } = require("../Controllers/userController");

router.get("/my-certificates", authMiddleware, getMyCertificates);

module.exports = router;