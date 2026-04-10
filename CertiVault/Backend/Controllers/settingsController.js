const User = require("../Modules/Users");
const bcrypt = require("bcryptjs");


// ✅ GET PROFILE
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "fullName email phone organizationName organizationEmail website logo notifications"
    );

    res.json(user);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ✅ UPDATE PROFILE
exports.updateProfile = async (req, res) => {
  try {
    const { fullName, email, phone } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { fullName, email, phone },
      { new: true }
    ).select("-password");

    res.json({ message: "Profile updated", user });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


// 🔐 CHANGE PASSWORD
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id);

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Incorrect current password" });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;

    await user.save();

    res.json({ message: "Password updated successfully" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


// 🏢 UPDATE ISSUER DETAILS
exports.updateIssuerDetails = async (req, res) => {
  try {
    const {
      organizationName,
      organizationEmail,
      website
    } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        organizationName,
        organizationEmail,
        website
      },
      { new: true }
    );

    res.json({ message: "Issuer details updated", user });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


// 🔔 UPDATE NOTIFICATIONS
exports.updateNotifications = async (req, res) => {
  try {
    const notifications = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { notifications },
      { new: true }
    );

    res.json({ message: "Preferences saved", notifications: user.notifications });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};