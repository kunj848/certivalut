const Certificate = require("../Modules/Certificates");
const mongoose = require("mongoose"); // add at top if not present
const ExcelJS = require("exceljs");
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");
const User = require("../Modules/Users"); // to get issuer name



// Generate unique certificate ID
const generateCertId = () => {
  const random = Math.floor(100000 + Math.random() * 900000);
  return `CERT-${new Date().getFullYear()}-${random}`;
};

// ✅ SINGLE CERTIFICATE
exports.createCertificate = async (req, res) => {
  try {
    const {
      recipientName,
      recipientEmail,
      certType,
      courseName,
      mentorName,
      deptHeadName,
      issueDate,
      expiryDate
    } = req.body;

    const certId = generateCertId();
    const fileName = `${certId}.pdf`;
    const issuer = await User.findById(req.user.id);
    const filePath = path.join(__dirname, "../certificates", fileName);

    const folderPath = path.join(__dirname, "../certificates");
    if (!fs.existsSync(folderPath)) fs.mkdirSync(folderPath);

    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margin: 0
    });

    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    const templatePath = path.join(__dirname, "../templates/certificate.jpg");
    const openSans = path.join(__dirname, "../fonts/Open Sans Regular.ttf");
    const openSansBold = path.join(__dirname, "../fonts/Open Sans Bold.ttf");
    const cursive = path.join(__dirname, "../fonts/Great Vibes Regular.ttf");
    const crimson = path.join(__dirname, "../fonts/Crimson Pro ExtraLight.ttf");

    const primaryColor = "#3d3b3a";

    // ===== BACKGROUND =====
    doc.image(templatePath, 0, 0, {
      width: doc.page.width,
      height: doc.page.height
    });

    // ===== COMPANY NAME (TOP RECTANGLE) =====
    if (issuer.organizationName) {
      doc.font(openSansBold)
        .fontSize(18)
        .fillColor("#ffffff") // white text for dark box
        .text(
          issuer.organizationName,
          0,
          110, // adjust if needed
          {
            align: "center"
          }
        );
    }

    // ===== DATE =====
    doc.font(openSans).fontSize(10).fillColor(primaryColor)
      .text(new Date(issueDate).toLocaleDateString(), 151, 65);

    // ===== CERT ID =====
    doc.text(certId, doc.page.width - 224, 65);

    // ===== CERT TYPE TITLE =====
    const certTypeTextMap = {
      diploma: "OF DIPLOMA",
      degree: "OF DEGREE",
      completion: "OF COMPLETION",
      achievement: "OF ACHIEVEMENT",
      participation: "OF PARTICIPATION"
    };

    const certTitle = certTypeTextMap[certType] || "CERTIFICATE";

    doc.font(crimson).fontSize(26).fillColor(primaryColor)
      .text(certTitle, 0, 250, { align: "center" });

    // ===== NAME =====
    doc.font(cursive).fontSize(42).fillColor(primaryColor)
      .text(recipientName, 0, 320, { align: "center" });

    // ===== COURSE =====
    doc.font(openSans).fontSize(14).fillColor(primaryColor)
      .text(`for completing the ${courseName}`, 0, 385, {
        align: "center",
        oblique: true
      });

    // ===== SIGNATURE SECTION =====

    // Mentor (LEFT)
    doc.font(openSansBold).fontSize(12).fillColor(primaryColor)
      .text(mentorName || "Mentor Name", 116, doc.page.height - 130, {
        width: 200,
        align: "center"
      });

    doc.font(openSans).fontSize(10)
      .text("Mentor", 116, doc.page.height - 100, {
        width: 200,
        align: "center"
      });

    // Dept Head (RIGHT)
    doc.font(openSansBold).fontSize(12)
      .text(deptHeadName || "Dept Head Name", doc.page.width - 304, doc.page.height - 130, {
        width: 200,
        align: "center"
      });

    doc.font(openSans).fontSize(10)
      .text("Head of Department", doc.page.width - 304, doc.page.height - 100, {
        width: 200,
        align: "center"
      });

    // ===== COMPANY LOGO (BOTTOM CENTER) =====
    // ===== COMPANY LOGO (CIRCULAR) =====
    if (issuer?.logo) {
      try {
        const logoPath = path.join(__dirname, "../", issuer.logo);

        const centerX = doc.page.width / 2;
        const centerY = doc.page.height - 115;
        const radius = 40;

        // Save state
        doc.save();

        // Create circle clip
        doc.circle(centerX, centerY, radius).clip();

        // Draw image inside circle
        doc.image(
          logoPath,
          centerX - radius,
          centerY - radius,
          {
            width: radius * 2,
            height: radius * 2
          }
        );

        // Restore state
        doc.restore();

      } catch (err) {
        console.log("Logo error:", err.message);
      }
    }

    doc.end();

    stream.on("finish", async () => {

      const certificate = await Certificate.create({
        certificateId: certId,
        recipientName,
        recipientEmail,
        certType,
        courseName,
        mentorName,
        deptHeadName,
        issueDate,
        expiryDate,
        issuedBy: req.user.id,
        pdfUrl: `/certificates/${fileName}`
      });

      // ===== EMAIL =====
      if (recipientEmail) {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        });

        await transporter.sendMail({
          from: `"CertiVault" <${process.env.EMAIL_USER}>`,
          to: recipientEmail,
          subject: "🎓 Your Certificate has been issued!",
          html: `
            <h2>Congratulations ${recipientName}</h2>
            <p>Your certificate has been issued.</p>
            <p><strong>Certificate ID:</strong> ${certId}</p>
            <p><strong>Course:</strong> ${courseName}</p>
            <p><strong>Issued By:</strong> ${issuer.fullName}</p>
          `
        });
      }

      res.status(201).json({
        message: "Certificate created successfully",
        certificate
      });
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ✅ BULK UPLOAD
exports.bulkUploadCertificates = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(req.file.path);

    const worksheet = workbook.worksheets[0];
    const certificates = [];

    const folderPath = path.join(__dirname, "../certificates");
    if (!fs.existsSync(folderPath)) fs.mkdirSync(folderPath);

    const templatePath = path.join(__dirname, "../templates/certificate.jpg");
    const openSans = path.join(__dirname, "../fonts/Open Sans Regular.ttf");
    const openSansBold = path.join(__dirname, "../fonts/Open Sans Bold.ttf");
    const cursive = path.join(__dirname, "../fonts/Great Vibes Regular.ttf");
    const crimson = path.join(__dirname, "../fonts/Crimson Pro ExtraLight.ttf");

    const primaryColor = "#3d3b3a";

    const certTypeTextMap = {
      diploma: "OF DIPLOMA",
      degree: "OF DEGREE",
      completion: "OF COMPLETION",
      achievement: "OF ACHIEVEMENT",
      participation: "OF PARTICIPATION"
    };

    // ✅ EMAIL SETUP (once)
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    // ✅ LOOP (SAFE async)
    for (let i = 2; i <= worksheet.rowCount; i++) {
      const row = worksheet.getRow(i);

      const name = row.getCell(1).text;
      if (!name) continue;

      const email = row.getCell(2).text;
      const certType = row.getCell(3).text?.toLowerCase().trim();
      const course = row.getCell(4).text;
      const mentorName = row.getCell(5).text;
      const deptHeadName = row.getCell(6).text;
      const issueDate = new Date(row.getCell(7).text);

      const certId = generateCertId();
      const fileName = `${certId}.pdf`;
      const issuer = await User.findById(req.user.id);
      const filePath = path.join(folderPath, fileName);

      const doc = new PDFDocument({
        size: "A4",
        layout: "landscape",
        margin: 0
      });

      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // ===== BACKGROUND =====
      doc.image(templatePath, 0, 0, {
        width: doc.page.width,
        height: doc.page.height
      });

      // ===== COMPANY NAME (TOP RECTANGLE) =====
      if (issuer.organizationName) {
        doc.font(openSansBold)
          .fontSize(18)
          .fillColor("#ffffff") // white text for dark box
          .text(
            issuer.organizationName,
            0,
            110, // adjust if needed
            {
              align: "center"
            }
          );
      }

      // ===== DATE =====
      doc.font(openSans).fontSize(10).fillColor(primaryColor)
        .text(issueDate.toLocaleDateString(), 151, 65);

      // ===== CERT ID =====
      doc.text(certId, doc.page.width - 224, 65);

      // ===== TITLE =====
      const certTitle = certTypeTextMap[certType] || "CERTIFICATE";

      doc.font(crimson).fontSize(26).fillColor(primaryColor)
        .text(certTitle, 0, 250, { align: "center" });

      // ===== NAME =====
      doc.font(cursive).fontSize(42)
        .text(name, 0, 320, { align: "center" });

      // ===== COURSE =====
      doc.font(openSans).fontSize(14)
        .text(`for completing the ${course}`, 0, 385, {
          align: "center"
        });

      // ===== MENTOR =====
      doc.font(openSansBold).fontSize(12)
        .text(mentorName || "Mentor Name", 116, doc.page.height - 130, {
          width: 200,
          align: "center"
        });

      doc.font(openSans).fontSize(10)
        .text("Mentor", 116, doc.page.height - 100, {
          width: 200,
          align: "center"
        });

      // ===== DEPT HEAD =====
      doc.font(openSansBold).fontSize(12)
        .text(deptHeadName || "Dept Head Name", doc.page.width - 304, doc.page.height - 130, {
          width: 200,
          align: "center"
        });

      doc.font(openSans).fontSize(10)
        .text("Head of Department", doc.page.width - 304, doc.page.height - 100, {
          width: 200,
          align: "center"
        });

      // ===== COMPANY LOGO (CIRCULAR) =====
      if (issuer?.logo) {
        try {
          const logoPath = path.join(__dirname, "../", issuer.logo);

          const centerX = doc.page.width / 2;
          const centerY = doc.page.height - 115;
          const radius = 40;

          // Save state
          doc.save();

          // Create circle clip
          doc.circle(centerX, centerY, radius).clip();

          // Draw image inside circle
          doc.image(
            logoPath,
            centerX - radius,
            centerY - radius,
            {
              width: radius * 2,
              height: radius * 2
            }
          );

          // Restore state
          doc.restore();

        } catch (err) {
          console.log("Logo error:", err.message);
        }
      }
      doc.end();

      // ✅ WAIT for PDF to finish
      await new Promise(resolve => stream.on("finish", resolve));

      // ✅ SAVE
      certificates.push({
        certificateId: certId,
        recipientName: name,
        recipientEmail: email,
        certType,
        courseName: course,
        mentorName,
        deptHeadName,
        issueDate,
        issuedBy: req.user.id,
        pdfUrl: `/certificates/${fileName}`
      });

      // ✅ SEND EMAIL
      if (email) {
        try {
          await transporter.sendMail({
            from: `"CertiVault" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: "🎓 Your Certificate has been issued!",
            html: `
              <h2>Congratulations ${name}</h2>
              <p>Your certificate has been issued.</p>
              <p><strong>Certificate ID:</strong> ${certId}</p>
              <p><strong>Course:</strong> ${course}</p>
              <p><strong>Issued By:</strong> ${issuer.fullName}</p>
            `
          });
        } catch (err) {
          console.error("Email failed:", email, err.message);
        }
      }
    }

    // ✅ INSERT ALL
    await Certificate.insertMany(certificates);

    res.json({
      message: "Bulk certificates created & emails sent",
      count: certificates.length
    });

  } catch (error) {
    console.error("Bulk Upload Error:", error);
    res.status(500).json({ error: error.message });
  }
};

// ✅ GET ISSUER CERTIFICATES
exports.getIssuedCertificates = async (req, res) => {
  try {
    const certificates = await Certificate.find({
      issuedBy: req.user.id
    });

    res.json(certificates);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// REVOKE
exports.revokeCertificate = async (req, res) => {
  try {
    const { id } = req.params;

    const cert = await Certificate.findByIdAndUpdate(
      id,
      { status: "revoked" },
      { new: true }
    );

    res.json({ message: "Certificate revoked", cert });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE
exports.deleteCertificate = async (req, res) => {
  try {
    const { id } = req.params;

    await Certificate.findByIdAndDelete(id);

    res.json({ message: "Certificate deleted" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

//ISSUER DASHBOARD STATS
exports.getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id; // ✅ Always use this

    const totalCertificates = await Certificate.countDocuments({
      issuedBy: userId
    });

    const revokedCertificates = await Certificate.countDocuments({
      issuedBy: userId,
      status: "revoked"
    });

    const totalVerifications = await Certificate.aggregate([
      { $match: { issuedBy: userId } }, // ✅ FIXED
      {
        $group: {
          _id: null,
          total: { $sum: "$verificationCount" }
        }
      }
    ]);

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const issuedThisMonth = await Certificate.countDocuments({
      issuedBy: userId,
      createdAt: { $gte: startOfMonth }
    });

    res.json({
      totalCertificates,
      revokedCertificates,
      totalVerifications: totalVerifications[0]?.total || 0,
      issuedThisMonth
    });

  } catch (error) {
    console.error("Stats Error:", error); // 🔥 helpful debug
    res.status(500).json({ error: error.message });
  }
};

exports.getCertificateById = async (req, res) => {
  try {
    const { id } = req.params;

    const certificate = await Certificate.findOne({ certificateId: id });

    if (!certificate) {
      return res.status(404).json({ message: "Certificate not found" });
    }

    // 🔥 THIS IS WHERE YOU ADD IT
    await Certificate.findOneAndUpdate(
      { certificateId: id },
      { $inc: { verificationCount: 1 } }
    );

    res.json(certificate);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getMonthlyStats = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id); // ✅ FIX

    const lastYear = new Date();
    lastYear.setMonth(lastYear.getMonth() - 11);
    lastYear.setDate(1);

    const data = await Certificate.aggregate([
      {
        $match: {
          issuedBy: userId, // ✅ now correct type
          createdAt: { $gte: lastYear }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: {
          "_id.year": 1,
          "_id.month": 1
        }
      }
    ]);

    res.json(data);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

exports.getRecentActivity = async (req, res) => {
  try {
    const userId = req.user.id;

    const activities = await Certificate.find({
      issuedBy: userId
    })
      .sort({ createdAt: -1 })
      .limit(5);

    res.json(activities);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// USER DASHBOARD STATS
exports.getUserStats = async (req, res) => {
  try {
    const email = req.user.email;
    const userId = req.user.id;

    // ✅ ALL USER CERTIFICATES
    const certs = await Certificate.find({
      $or: [
        { recipientEmail: email },
        { claimedBy: userId }
      ]
    });

    // TOTAL
    const total = certs.length;

    // VERIFIED (at least verified once)
    const verified = certs.filter(c => c.verificationCount > 0).length;

    // DOWNLOADS (we will track now)
    const downloads = certs.reduce((sum, c) => sum + (c.downloadCount || 0), 0);

    // LAST 30 DAYS
    const last30 = new Date();
    last30.setDate(last30.getDate() - 30);

    const recent = certs.filter(c => new Date(c.createdAt) >= last30).length;

    res.json({ total, verified, downloads, recent });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getUserMonthlyStats = async (req, res) => {
  try {
    const email = req.user.email;

    const lastYear = new Date();
    lastYear.setMonth(lastYear.getMonth() - 11);

    const data = await Certificate.aggregate([
      {
        $match: {
          $or: [
            { recipientEmail: email },
            { claimedBy: new mongoose.Types.ObjectId(req.user.id) }
          ],
          createdAt: { $gte: lastYear }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" }
          },
          count: { $sum: 1 }
        }
      }
    ]);

    res.json(data);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getUserActivity = async (req, res) => {
  try {
    const email = req.user.email;

    const data = await Certificate.find({
      $or: [
        { recipientEmail: email },
        { claimedBy: req.user.id }
      ]
    })
      .sort({ createdAt: -1 })
      .limit(5);

    res.json(data);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.claimCertificate = async (req, res) => {
  try {
    const { id } = req.params;

    const cert = await Certificate.findOne({ certificateId: id });

    if (!cert) {
      return res.status(404).json({ message: "Certificate not found" });
    }

    // ✅ only claim once
    if (!cert.claimedBy) {
      cert.claimedBy = req.user.id;
      await cert.save();
    }

    res.json({ message: "Certificate added to your account" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.incrementDownload = async (req, res) => {
  try {
    const { id } = req.params;

    await Certificate.findOneAndUpdate(
      { certificateId: id },
      { $inc: { downloadCount: 1 } }
    );

    res.json({ message: "Download counted" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};