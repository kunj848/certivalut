const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      unique: true
    },
    fullName: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      unique: true
    },
    password: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ["admin", "issuer", "user"],
      required: true
    },

    otp: String,
    otpExpiry: Date,

    phone: String,

    organizationName: String,
    organizationEmail: String,
    website: String,
    logo: String,

    notifications: {
      certificateIssued: { type: Boolean, default: true },
      bulkUpload: { type: Boolean, default: true },
      revocation: { type: Boolean, default: true },
      systemUpdates: { type: Boolean, default: false }
    }
  },
  { timestamps: true }
);

// Auto-generate userId before saving
userSchema.pre("save", async function () {
  if (!this.userId) {
    const random = Math.floor(1000 + Math.random() * 9000);
    this.userId = `CVS-${random}`;
  }
});

module.exports = mongoose.model("User", userSchema);