const express = require("express");
const router = express.Router();

const authMiddleware = require("../Middleware/authMiddleware");
const roleMiddleware = require("../Middleware/roleMiddleware");

const {
  createCertificate,
  bulkUploadCertificates,
  getIssuedCertificates,
  revokeCertificate,
  deleteCertificate,
  getDashboardStats,
  getCertificateById,
  getMonthlyStats,
  getRecentActivity,
  getUserActivity,
  getUserMonthlyStats,
  getUserStats,
  claimCertificate,
  incrementDownload
} = require("../Controllers/issueCerti");

const multer = require("multer");

// File upload config
const upload = multer({ dest: "uploads/" });

// Routes
router.post("/create", authMiddleware, roleMiddleware("issuer"),  createCertificate);

router.post("/bulk-upload", authMiddleware, roleMiddleware("issuer"), upload.single("file"), bulkUploadCertificates);

router.get("/my-issued", authMiddleware, roleMiddleware("issuer"), getIssuedCertificates);

router.put("/revoke/:id", authMiddleware, roleMiddleware("issuer"), revokeCertificate);

router.delete("/delete/:id", authMiddleware, roleMiddleware("issuer"), deleteCertificate);

router.get("/stats", authMiddleware, roleMiddleware("issuer"), getDashboardStats);

router.get("/view/:id", authMiddleware, roleMiddleware("issuer"), getCertificateById);

router.get("/monthly-stats", authMiddleware, roleMiddleware("issuer"), getMonthlyStats);

router.get("/recent-activity", authMiddleware, roleMiddleware("issuer"), getRecentActivity);

router.get("/user-stats", authMiddleware, roleMiddleware("user"), getUserStats);
router.get("/user-monthly", authMiddleware, roleMiddleware("user"), getUserMonthlyStats);
router.get("/user-activity", authMiddleware, roleMiddleware("user"), getUserActivity);
router.get("/verify/:id", authMiddleware, roleMiddleware("user"), getCertificateById);

router.post("/claim/:id", authMiddleware, roleMiddleware("user"), claimCertificate);
router.post("/download/:id", authMiddleware, roleMiddleware("user"), incrementDownload);
module.exports = router;