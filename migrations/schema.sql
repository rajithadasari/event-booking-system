
-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user'
        CHECK (role IN ('user', 'organiser')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. EVENTS TABLE
CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    organiser_id INTEGER NOT NULL REFERENCES users(id),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    starts_at TIMESTAMPTZ,
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    seats_available INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    CHECK (
        seats_available >= 0
        AND seats_available <= capacity
    )
);

-- 3. RESERVATIONS TABLE
CREATE TABLE IF NOT EXISTS reservations (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    seats INTEGER NOT NULL CHECK (seats > 0),

    status VARCHAR(20) NOT NULL
        CHECK (status IN (
            'HELD',
            'CONFIRMED',
            'CANCELLED',
            'EXPIRED'
        )),

    expires_at TIMESTAMPTZ NOT NULL,
    idempotency_key TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    confirmed_at TIMESTAMPTZ
);

-- 4. PREVENT DUPLICATE CONFIRMATIONS
CREATE UNIQUE INDEX IF NOT EXISTS
    unique_user_idempotency
ON reservations (user_id, idempotency_key)
WHERE idempotency_key IS NOT NULL;

-- 5. INDEX FOR FINDING EXPIRED HOLDS
CREATE INDEX IF NOT EXISTS
    idx_reservation_expiry
ON reservations (status, expires_at);

-- 6. INDEX FOR FINDING USER BOOKINGS
CREATE INDEX IF NOT EXISTS
    idx_reservation_user
ON reservations (user_id);
