# AI Usage and Development Notes

## Project

Event Booking System – Snovasys Fresher Hiring Challenge 2026.

## AI Assistance

I used ChatGPT as a learning and development assistant while building this project.

AI assistance helped me understand:

- Node.js and Express.js.
- PostgreSQL database design.
- User registration and JWT authentication.
- Event creation and listing.
- Temporary seat reservations.
- Reservation confirmation and cancellation.
- Database transactions and concurrency.
- Automatic reservation expiry.
- API testing using PowerShell.

## Issues Encountered and Fixes

### 1. Database connection

**Issue:** PostgreSQL was not installed locally.

**Fix:** Used Neon as a hosted PostgreSQL database and connected the application using the database connection string.

### 2. Reservation expiry worker

**Issue:** An SQL syntax error occurred in the reservation expiry query.

**Fix:** Corrected the order of the SQL clauses and tested the worker again.

### 3. Reservation confirmation

**Issue:** A confirmation retry initially failed because a different idempotency key was used.

**Fix:** Retried the same reservation using the original idempotency key.

### 4. Parameterised SQL

**Issue:** Parameter placeholders such as `$1` and `$2` caused errors when copied directly into the Neon SQL Editor.

**Fix:** Learned that these placeholders are supplied by the Node.js PostgreSQL driver when executing queries from application code.

### 5. Reservation ownership

**Issue:** Needed to ensure that one user could not confirm another user's reservation.

**Fix:** Added ownership checks using the authenticated user's ID in reservation queries.

### 6. Concurrent reservations

**Issue:** Needed to prevent multiple users from booking more seats than an event has available.

**Fix:** Used an atomic database update that decreases available seats only when sufficient seats remain.

## Testing Performed

- User registration and login.
- Organiser-only event creation.
- Public event listing.
- Temporary seat holds.
- Automatic expiry and seat restoration.
- Reservation confirmation.
- Idempotent confirmation retry.
- Viewing personal bookings.
- Reservation cancellation.
- Concurrent reservation attempts.
- Reservation ownership checks.

## Learning Outcome

Through this project, I learned how to build REST APIs, connect a backend to a hosted PostgreSQL database, implement authentication, manage reservations using database transactions, and test application behaviour using PowerShell.

I also learned how to use AI assistance to understand errors, debug code, and improve my implementation.