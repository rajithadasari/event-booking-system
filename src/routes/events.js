
const express = require("express");
const pool = require("../db");

const {
  authenticateToken,
  requireRole
} = require("../middleware/auth");

const router = express.Router();

// CREATE EVENT - Organisers only
router.post(
  "/",
  authenticateToken,
  requireRole("organiser"),
  async (req, res) => {
    try {
      const {
        title,
        description,
        starts_at,
        capacity
      } = req.body;

      if (
        !title ||
        !Number.isInteger(capacity) ||
        capacity <= 0
      ) {
        return res.status(400).json({
          message: "Valid title and positive capacity are required"
        });
      }

      const result = await pool.query(
        `INSERT INTO events
          (organiser_id, title, description, starts_at, capacity, seats_available)
         VALUES ($1, $2, $3, $4, $5, $5)
         RETURNING *`,
        [
          req.user.id,
          title.trim(),
          description || null,
          starts_at || null,
          capacity
        ]
      );

      res.status(201).json({
        message: "Event created successfully",
        event: result.rows[0]
      });

    } catch (error) {
      console.error("Create event error:", error.message);

      res.status(500).json({
        message: "Could not create event"
      });
    }
  }
);

// VIEW ALL EVENTS - Public
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         e.id,
         e.title,
         e.description,
         e.starts_at,
         e.capacity,
         e.seats_available,
         e.created_at,
         u.name AS organiser_name
       FROM events e
       JOIN users u ON e.organiser_id = u.id
       ORDER BY e.starts_at ASC NULLS LAST`
    );

    res.json({
      events: result.rows
    });

  } catch (error) {
    console.error("Fetch events error:", error.message);

    res.status(500).json({
      message: "Could not fetch events"
    });
  }
});

module.exports = router;
