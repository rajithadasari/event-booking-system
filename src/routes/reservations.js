
const express = require("express");
const pool = require("../db");

const {
  authenticateToken
} = require("../middleware/auth");

const router = express.Router();

// ==========================================
// 1. HOLD SEATS FOR 2 MINUTES
// ==========================================

router.post("/hold", authenticateToken, async (req, res) => {
  const { event_id, seats } = req.body;

  if (
    !Number.isInteger(event_id) ||
    !Number.isInteger(seats) ||
    seats < 1 ||
    seats > 10
  ) {
    return res.status(400).json({
      message: "Valid event_id and seats (1 to 10) are required"
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Atomically decrease available seats
    const eventResult = await client.query(
      `UPDATE events
       SET seats_available = seats_available - $1
       WHERE id = $2
       AND seats_available >= $1
       RETURNING id, title, seats_available`,
      [seats, event_id]
    );

    if (eventResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        message: "Event not found or insufficient seats"
      });
    }

    // Create a temporary reservation
    const reservationResult = await client.query(
      `INSERT INTO reservations
       (event_id, user_id, seats, status, expires_at)
       VALUES ($1, $2, $3, 'HELD', NOW() + INTERVAL '2 minutes')
       RETURNING *`,
      [event_id, req.user.id, seats]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Seats held successfully for 2 minutes",
      reservation: reservationResult.rows[0],
      seats_available: eventResult.rows[0].seats_available
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Hold error:", error.message);

    res.status(500).json({
      message: "Could not hold seats"
    });

  } finally {
    client.release();
  }
});


// ==========================================
// 2. CONFIRM A RESERVATION
// ==========================================

router.post("/:id/confirm", authenticateToken, async (req, res) => {
  const reservationId = Number(req.params.id);
  const idempotencyKey = req.headers["idempotency-key"];

  if (!Number.isInteger(reservationId) || reservationId <= 0) {
    return res.status(400).json({
      message: "Invalid reservation ID"
    });
  }

  if (
    typeof idempotencyKey !== "string" ||
    idempotencyKey.trim().length < 8 ||
    idempotencyKey.trim().length > 200
  ) {
    return res.status(400).json({
      message: "A valid Idempotency-Key header is required"
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock this reservation while confirming it
    const result = await client.query(
      `SELECT *
       FROM reservations
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [reservationId, req.user.id]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Reservation not found"
      });
    }

    const reservation = result.rows[0];

    // A previously confirmed booking is returned again
    if (reservation.status === "CONFIRMED") {
      if (reservation.idempotency_key !== idempotencyKey.trim()) {
        await client.query("ROLLBACK");

        return res.status(409).json({
          message: "Reservation was already confirmed with another key"
        });
      }

      await client.query("COMMIT");

      return res.json({
        message: "Reservation already confirmed",
        reservation
      });
    }

    if (reservation.status !== "HELD") {
      await client.query("ROLLBACK");

      return res.status(409).json({
        message: "Reservation is not active"
      });
    }

    // Check expiry using database time
    const expiryCheck = await client.query(
      "SELECT expires_at > NOW() AS is_active FROM reservations WHERE id = $1",
      [reservationId]
    );

    if (!expiryCheck.rows[0].is_active) {
      await client.query(
        `UPDATE reservations
         SET status = 'EXPIRED'
         WHERE id = $1 AND status = 'HELD'`,
        [reservationId]
      );

      await client.query(
        `UPDATE events
         SET seats_available = seats_available + $1
         WHERE id = $2`,
        [reservation.seats, reservation.event_id]
      );

      await client.query("COMMIT");

      return res.status(409).json({
        message: "Reservation expired. Seats have been released."
      });
    }

    // Save confirmation and idempotency key
    const confirmed = await client.query(
      `UPDATE reservations
       SET status = 'CONFIRMED',
           idempotency_key = $1,
           confirmed_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [idempotencyKey.trim(), reservationId]
    );

    await client.query("COMMIT");

    res.json({
      message: "Booking confirmed successfully",
      reservation: confirmed.rows[0]
    });

  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      return res.status(409).json({
        message: "This idempotency key has already been used"
      });
    }

    console.error("Confirmation error:", error.message);

    res.status(500).json({
      message: "Could not confirm reservation"
    });

  } finally {
    client.release();
  }
});


// ==========================================
// 3. VIEW MY BOOKINGS
// ==========================================

router.get("/my-bookings", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         r.id,
         r.event_id,
         r.seats,
         r.status,
         r.expires_at,
         r.confirmed_at,
         e.title AS event_title,
         e.starts_at
       FROM reservations r
       JOIN events e ON e.id = r.event_id
       WHERE r.user_id = $1
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );

    res.json({
      bookings: result.rows
    });

  } catch (error) {
    console.error("My bookings error:", error.message);

    res.status(500).json({
      message: "Could not fetch bookings"
    });
  }
});


// ==========================================
// 4. CANCEL A CONFIRMED BOOKING
// ==========================================

router.post("/:id/cancel", authenticateToken, async (req, res) => {
  const reservationId = Number(req.params.id);

  if (!Number.isInteger(reservationId) || reservationId <= 0) {
    return res.status(400).json({
      message: "Invalid reservation ID"
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `UPDATE reservations
       SET status = 'CANCELLED'
       WHERE id = $1
         AND user_id = $2
         AND status = 'CONFIRMED'
       RETURNING event_id, seats`,
      [reservationId, req.user.id]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Confirmed booking not found"
      });
    }

    const booking = result.rows[0];

    await client.query(
      `UPDATE events
       SET seats_available = seats_available + $1
       WHERE id = $2`,
      [booking.seats, booking.event_id]
    );

    await client.query("COMMIT");

    res.json({
      message: "Booking cancelled successfully",
      seats_released: booking.seats
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Cancellation error:", error.message);

    res.status(500).json({
      message: "Could not cancel booking"
    });

  } finally {
    client.release();
  }
});

module.exports = router;
