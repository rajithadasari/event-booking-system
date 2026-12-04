# Event Booking System
## Live Demo

[Open Event Booking System](https://event-booking-system-cfz4.onrender.com)
## Project Overview

The Event Booking System is a backend application that allows users to browse events, temporarily reserve seats, confirm bookings, and cancel confirmed reservations.

The application also supports organisers who can create events with a fixed seat capacity.

## Technologies Used

- Node.js
- Express.js
- PostgreSQL
- Neon (hosted PostgreSQL database)
- JWT Authentication
- bcryptjs
- REST API

## Features

- User registration and login.
- Secure password hashing.
- JWT-based authentication.
- Organiser-only event creation.
- Public event listing.
- Temporary seat reservations with a 2-minute expiry.
- Reservation confirmation.
- Idempotent confirmation using an idempotency key.
- Booking cancellation.
- View personal bookings.
- Automatic expiry of temporary reservations.
- Protection against overselling through atomic database updates.
- Ownership checks for reservations.

## Project Structure

```text
booking-app/
├── migrations/
│   └── schema.sql
├── public/
├── src/
│   ├── middleware/
│   ├── routes/
│   ├── workers/
│   ├── db.js
│   └── server.js
├── tests/
├── .env
├── .gitignore
├── package.json
├── README.md
└── PROMPTS.md
```

## Installation

1. Clone the repository.
2. Open the project folder in a terminal.
3. Install dependencies:

```bash
npm install
```

4. Create a `.env` file in the project root:

```env
DATABASE_URL=your_neon_database_connection_string
PORT=3000
JWT_SECRET=your_secret_key
```

Do not share or commit your `.env` file.

## Run the Application

Start the server:

```bash
node src/server.js
```

The API will run at:

```text
http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Login |
| GET | `/api/events` | View events |
| POST | `/api/events` | Create an event (organiser) |
| POST | `/api/reservations/hold` | Temporarily hold seats |
| POST | `/api/reservations/:id/confirm` | Confirm a reservation |
| POST | `/api/reservations/:id/cancel` | Cancel a confirmed booking |
| GET | `/api/reservations/my-bookings` | View personal bookings |

Protected endpoints require a valid JWT access token.

## Reservation Process

1. A user selects an event and the number of seats.
2. The system temporarily holds the requested seats for 2 minutes.
3. The user confirms the reservation before it expires.
4. A confirmed reservation can be cancelled.
5. Expired or cancelled reservations release their seats back to the event.

## Database

The application uses PostgreSQL with three main tables:

- `users`
- `events`
- `reservations`

Database schema is available in `migrations/schema.sql`.

## Security and Reliability

- Passwords are stored as bcrypt hashes.
- JWT authentication protects private endpoints.
- Organiser permissions are checked on the server.
- Reservation ownership is checked before confirmation and cancellation.
- Atomic database updates help prevent overselling.
- Database transactions keep reservation and seat updates consistent.

## Author

Developed as part of the Snovasys Fresher Hiring Challenge 2026.
