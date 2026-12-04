
const API_URL = "";


// ==========================================
// 1. LOAD EVENTS FROM BACKEND
// ==========================================

async function loadEvents() {
    const eventsContainer = document.getElementById("events-container");

    try {
        const response = await fetch(`${API_URL}/api/events`);

        if (!response.ok) {
            throw new Error("Unable to load events");
        }

        const data = await response.json();

        eventsContainer.innerHTML = "";

        data.events.forEach(event => {
            const eventCard = document.createElement("div");

            eventCard.className = "col-md-6 col-lg-4 mb-4";

            const maxSeats = Math.min(10, event.seats_available);

            eventCard.innerHTML = `
                <div class="event-card h-100">
                    <h3>${escapeHTML(event.title)}</h3>

                    <p>${escapeHTML(event.description || "No description available")}</p>

                    <p><strong>Date:</strong>
                        ${event.starts_at
                            ? new Date(event.starts_at).toLocaleDateString()
                            : "Not specified"}
                    </p>

                    <p><strong>Total seats:</strong> ${event.capacity}</p>

                    <p><strong>Available seats:</strong> ${event.seats_available}</p>

                    <div class="mt-3">
                        <label for="seats-${event.id}">
                            Number of seats:
                        </label>

                        <input
                            type="number"
                            class="form-control seat-input mt-2"
                            id="seats-${event.id}"
                            min="1"
                            max="${maxSeats}"
                            value="1"
                            style="width: 110px;"
                            ${event.seats_available === 0 ? "disabled" : ""}
                        >

                        <button
                            class="btn btn-primary mt-2 hold-button"
                            data-event-id="${event.id}"
                            ${event.seats_available === 0 ? "disabled" : ""}
                        >
                            ${event.seats_available === 0 ? "Sold Out" : "Book Seats"}
                        </button>

                        <p id="booking-message-${event.id}" class="mt-2"></p>
                    </div>
                </div>
            `;

            eventsContainer.appendChild(eventCard);
        });

    } catch (error) {
        eventsContainer.innerHTML =
            "<p class='text-danger text-center'>Unable to load events. Please try again.</p>";

        console.error("Events loading error:", error);
    }
}


// ==========================================
// 2. PREVENT HTML INJECTION
// ==========================================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// ==========================================
// 3. SHOW LOGIN FORM
// ==========================================

function showLogin() {
    document.getElementById("login-section").classList.remove("d-none");
    document.getElementById("register-section").classList.add("d-none");
    document.getElementById("my-bookings-section").classList.add("d-none");

    document.getElementById("login-section").scrollIntoView({
        behavior: "smooth"
    });
}


// ==========================================
// 4. SHOW REGISTER FORM
// ==========================================

function showRegister() {
    document.getElementById("register-section").classList.remove("d-none");
    document.getElementById("login-section").classList.add("d-none");
    document.getElementById("my-bookings-section").classList.add("d-none");

    document.getElementById("register-section").scrollIntoView({
        behavior: "smooth"
    });
}


// ==========================================
// 5. USER REGISTRATION
// ==========================================

async function registerUser(event) {
    event.preventDefault();

    const name = document.getElementById("register-name").value;
    const email = document.getElementById("register-email").value;
    const password = document.getElementById("register-password").value;

    const message = document.getElementById("register-message");

    try {
        const response = await fetch(`${API_URL}/api/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed");
        }

        message.textContent = data.message || "Registration successful!";
        message.style.color = "green";

        document.getElementById("register-form").reset();

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";
    }
}


// ==========================================
// 6. USER LOGIN
// ==========================================

async function loginUser(event) {
    event.preventDefault();

    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    const message = document.getElementById("login-message");

    try {
        const response = await fetch(`${API_URL}/api/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed");
        }

        sessionStorage.setItem("token", data.token);

        message.textContent = "Login successful! Welcome!";
        message.style.color = "green";

        document.getElementById("login-form").reset();

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";
    }
}


// ==========================================
// 7. HOLD SEATS FOR 2 MINUTES
// ==========================================

async function holdSeats(eventId) {
    const token = sessionStorage.getItem("token");

    if (!token) {
        alert("Please log in before booking seats.");
        showLogin();
        return;
    }

    const seatsInput = document.getElementById(`seats-${eventId}`);
    const message = document.getElementById(`booking-message-${eventId}`);

    const seats = Number(seatsInput.value);

    if (!Number.isInteger(seats) || seats < 1 || seats > 10) {
        message.textContent = "Please select between 1 and 10 seats.";
        message.style.color = "red";
        return;
    }

    try {
        message.textContent = "Holding your seats...";
        message.style.color = "blue";

        const response = await fetch(`${API_URL}/api/reservations/hold`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                event_id: Number(eventId),
                seats: seats
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to hold seats");
        }

        const reservation = data.reservation || data;
        const reservationId = reservation.id || reservation.reservation_id;

        if (!reservationId) {
            throw new Error("Reservation ID was not returned.");
        }

        message.textContent =
            `Seats held successfully! Reservation ID: ${reservationId}. You have 2 minutes to confirm.`;

        message.style.color = "green";

        // Create Confirm Booking button
        const confirmButton = document.createElement("button");

        confirmButton.textContent = "Confirm Booking";
        confirmButton.className = "btn btn-success mt-2";
        confirmButton.type = "button";

        // Generate an idempotency key
        const idempotencyKey = crypto.randomUUID();

        confirmButton.addEventListener("click", async () => {
            confirmButton.disabled = true;
            confirmButton.textContent = "Confirming...";

            try {
                const confirmResponse = await fetch(
                    `${API_URL}/api/reservations/${reservationId}/confirm`,
                    {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${token}`,
                            "Idempotency-Key": idempotencyKey
                        }
                    }
                );

                const confirmData = await confirmResponse.json();

                if (!confirmResponse.ok) {
                    throw new Error(
                        confirmData.message || "Booking confirmation failed"
                    );
                }

                message.textContent =
                    "Booking confirmed successfully! Your seats are reserved.";

                message.style.color = "green";

                confirmButton.textContent = "Booking Confirmed";

                // Refresh available seats
                loadEvents();

            } catch (error) {
                message.textContent = error.message;
                message.style.color = "red";

                confirmButton.disabled = false;
                confirmButton.textContent = "Confirm Booking";

                console.error("Confirmation error:", error);
            }
        });

        message.appendChild(document.createElement("br"));
        message.appendChild(confirmButton);

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";

        console.error("Seat holding error:", error);
    }
}


// ==========================================
// 8. SHOW MY BOOKINGS
// ==========================================

function showMyBookings() {
    const token = sessionStorage.getItem("token");

    if (!token) {
        alert("Please log in to view your bookings.");
        showLogin();
        return;
    }

    document.getElementById("login-section").classList.add("d-none");
    document.getElementById("register-section").classList.add("d-none");
    document.getElementById("my-bookings-section").classList.remove("d-none");

    document.getElementById("my-bookings-section").scrollIntoView({
        behavior: "smooth"
    });

    loadMyBookings();
}


// ==========================================
// 9. LOAD MY BOOKINGS FROM DATABASE
// ==========================================

async function loadMyBookings() {
    const token = sessionStorage.getItem("token");
    const container = document.getElementById("bookings-container");

    container.innerHTML = `
        <p class="text-center">Loading your bookings...</p>
    `;

    try {
        const response = await fetch(
            `${API_URL}/api/reservations/my-bookings`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Could not load bookings");
        }

        if (!data.bookings || data.bookings.length === 0) {
            container.innerHTML = `
                <p class="text-center">
                    You have not made any bookings yet.
                </p>
            `;
            return;
        }

        container.innerHTML = "";

        data.bookings.forEach(booking => {
            const eventDate = booking.starts_at
                ? new Date(booking.starts_at).toLocaleString()
                : "Not specified";

            const status = String(booking.status).toUpperCase();

            const bookingCard = document.createElement("div");

            bookingCard.className = "card shadow-sm mb-3";

            bookingCard.innerHTML = `
                <div class="card-body">

                    <h5 class="card-title">
                        ${escapeHTML(booking.event_title)}
                    </h5>

                    <p>
                        <strong>Booking ID:</strong>
                        ${booking.id}
                    </p>

                    <p>
                        <strong>Seats:</strong>
                        ${booking.seats}
                    </p>

                    <p>
                        <strong>Event Date:</strong>
                        ${escapeHTML(eventDate)}
                    </p>

                    <p>
                        <strong>Status:</strong>
                        ${escapeHTML(status)}
                    </p>

                    ${
                        status === "CONFIRMED"
                        ? `
                            <button
                                class="btn btn-danger cancel-booking-button"
                                data-booking-id="${booking.id}"
                            >
                                Cancel Booking
                            </button>
                        `
                        : ""
                    }

                </div>
            `;

            container.appendChild(bookingCard);
        });

    } catch (error) {
        container.innerHTML = `
            <p class="text-danger text-center">
                ${escapeHTML(error.message)}
            </p>
        `;

        console.error("My bookings error:", error);
    }
}


// ==========================================
// 10. CANCEL A CONFIRMED BOOKING
// ==========================================

async function cancelBooking(bookingId) {
    const token = sessionStorage.getItem("token");

    const confirmed = confirm(
        "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/api/reservations/${bookingId}/cancel`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Could not cancel booking");
        }

        alert("Booking cancelled successfully!");

        // Refresh bookings and event availability
        await loadMyBookings();
        await loadEvents();

    } catch (error) {
        alert(error.message);
        console.error("Cancellation error:", error);
    }
}


// ==========================================
// 11. CONNECT ALL BUTTONS AND FORMS
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    // Login and Register navigation
    document.getElementById("login-button")
        .addEventListener("click", showLogin);

    document.getElementById("register-button")
        .addEventListener("click", showRegister);

    // My Bookings navigation
    document.getElementById("my-bookings-button")
        .addEventListener("click", showMyBookings);

    // Registration form
    document.getElementById("register-form")
        .addEventListener("submit", registerUser);

    // Login form
    document.getElementById("login-form")
        .addEventListener("submit", loginUser);

    // Book Seats buttons
    document.getElementById("events-container")
        .addEventListener("click", event => {

            const button = event.target.closest(".hold-button");

            if (!button) {
                return;
            }

            const eventId = button.dataset.eventId;

            holdSeats(eventId);
        });

    // Cancel Booking buttons
    document.getElementById("bookings-container")
        .addEventListener("click", event => {

            const button = event.target.closest(".cancel-booking-button");

            if (!button) {
                return;
            }

            const bookingId = button.dataset.bookingId;

            cancelBooking(bookingId);
        });

    // Load events when page opens
    loadEvents();
});
