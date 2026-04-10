const express = require("express");
const router = express.Router();
const User = require("../Modules/Users");

const authMiddleware = require("../Middleware/authMiddleware");

const {
  getProfile,
  updateProfile,
  changePassword,
  updateIssuerDetails,
  updateNotifications
} = require("../Controllers/settingsController");


// PROFILE
router.get("/profile", authMiddleware, getProfile);
router.put("/profile", authMiddleware, updateProfile);

// PASSWORD
router.put("/password", authMiddleware, changePassword);

// ISSUER DETAILS
router.put("/issuer", authMiddleware, updateIssuerDetails);

// NOTIFICATIONS
router.put("/notifications", authMiddleware, updateNotifications);

const multer = require("multer");

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const upload = multer({ storage });

router.post("/logo", authMiddleware, upload.single("logo"), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { logo: "uploads/" + req.file.filename },
      { new: true }
    );

    res.json({
      message: "Logo uploaded",
      logo: "uploads/" + req.file.filename
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;