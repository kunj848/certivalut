const mongoose = require("mongoose");

const certificateSchema = new mongoose.Schema(
  {
    certificateId: {
      type: String,
      required: true
    },
    recipientName: {
      type: String,
      required: true
    },
    recipientEmail: {
      type: String
    },
    certType: {
      type: String,
      required: true
    },
    courseName: {
      type: String,
      required: true
    },
    mentorName: {
      type: String,
      required: true
    },
    deptHeadName: {
      type: String,
      required: true
    },
    issueDate: {
      type: Date
    },
    expiryDate: {
      type: Date
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    status: {
      type: String,
      enum: ["active", "revoked"],
      default: "active"
    },

    verificationCount: {
      type: Number,
      default: 0
    },

    pdfUrl: {
      type: String
    },

    claimedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    downloadCount: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Certificate", certificateSchema);