
require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const authRoutes = require("./routes/auth");
const reservationRoutes = require("./routes/reservations");
const eventRoutes = require("./routes/events");

const startExpiryWorker = require("./workers/expireReservations");

const app = express();
const PORT = process.env.PORT || 3000;

// Basic security and request handling
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

// Test route
app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

// Authentication routes

app.use("/api/auth", authRoutes);

// Event routes
app.use("/api/events", eventRoutes);

// Reservation routes
app.use("/api/reservations", reservationRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    message: "Route not found"
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);

  // Start automatic reservation expiry
  startExpiryWorker();
});
