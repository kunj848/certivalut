const Certificate = require("../Modules/Certificates");

// Get logged-in user's certificates
exports.getMyCertificates = async (req, res) => {
  try {
    const certificates = await Certificate.find({
      $or: [
        { recipientEmail: req.user.email },
        { claimedBy: req.user.id }
      ]
    });

    res.json(certificates);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};