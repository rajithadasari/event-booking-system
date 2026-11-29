
const pool = require("../db");

// Release expired reservations
async function expireReservations() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Find expired holds and lock them safely.
    // SKIP LOCKED prevents two workers processing
    // the same reservation simultaneously.
    const result = await client.query(
      `WITH expired_holds AS (
         SELECT id
         FROM reservations
         WHERE status = 'HELD'
           AND expires_at <= NOW()
         ORDER BY expires_at
         FOR UPDATE SKIP LOCKED
         LIMIT 100
       )
       UPDATE reservations AS r
       SET status = 'EXPIRED'
       FROM expired_holds AS h
       WHERE r.id = h.id
       RETURNING r.event_id, r.seats`
    );

    // Group released seats by event
    const releasedSeats = {};

    for (const reservation of result.rows) {
      const eventId = reservation.event_id;

      releasedSeats[eventId] =
        (releasedSeats[eventId] || 0) +
        reservation.seats;
    }

    // Return seats to their respective events
    for (const [eventId, seats] of Object.entries(releasedSeats)) {
      await client.query(
        `UPDATE events
         SET seats_available = seats_available + $1
         WHERE id = $2`,
        [seats, eventId]
      );
    }

    await client.query("COMMIT");

    if (result.rows.length > 0) {
      console.log(
        `Expired ${result.rows.length} reservation(s). Seats released.`
      );
    }

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Reservation expiry error:", error.message);

  } finally {
    client.release();
  }
}

// Start background worker
function startExpiryWorker() {
  console.log("Reservation expiry worker started.");

  // Check every 15 seconds
  setInterval(() => {
    expireReservations().catch((error) => {
      console.error("Expiry worker failed:", error.message);
    });
  }, 15000);

  // Also check immediately when the server starts
  expireReservations().catch((error) => {
    console.error("Initial expiry check failed:", error.message);
  });
}

module.exports = startExpiryWorker;
