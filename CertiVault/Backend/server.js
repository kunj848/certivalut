require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
require("./db");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend static files
app.use(express.static(path.join(__dirname, "../frontend")));

// Test Route
app.get("/", (req, res) => {
  res.send("Backend Running Successfully");
});

// Routes
const authRoutes = require("./Routes/authRoutes");
app.use("/api/auth", authRoutes);

const userRoutes = require("./Routes/userRoutes");
app.use("/api/user", userRoutes);

//Issue route
const issuerRoutes = require("./Routes/issueRoutes");
app.use("/api/issuer", issuerRoutes);

app.use("/certificates", express.static(path.join(__dirname, "certificates")));

//settings
const settingsRoutes = require("./Routes/settingsRoutes");
app.use("/api/settings", settingsRoutes);
app.use("/uploads", express.static("uploads"));

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});