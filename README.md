# EventHive API

A backend for an event and ticket booking platform. Organizers create events with a fixed number of seats, and attendees book tickets. Seat counts stay correct even when many people book at the same time.

**Live URL:** _to be added after deployment_

---

## Tech Stack

| Technology | Purpose |
| :--- | :--- |
| Node.js 22.x or 24.x (LTS) | Runtime |
| TypeScript (strict mode) | Language |
| Express 5 | Web framework |
| PostgreSQL (Neon) | Database |
| `pg` (`Pool`) | Database driver, raw parameterized SQL |
| bcryptjs | Password hashing (salt rounds: 10) |
| jsonwebtoken | JWT creation and checking |
| dotenv | Loads `.env` for local development |

---

## Project Structure

```text
express/
├── README.md
├── package.json
├── tsconfig.json
├── .env.example
├── .gitignore
└── src/
    ├── app.ts                       # Express app, middleware and route setup
    ├── server.ts                    # Local startup (npm run dev)
    ├── config/
    │   ├── env.ts                   # Reads and checks environment variables
    │   └── db.ts                    # PostgreSQL pool and table creation
    ├── middleware/
    │   ├── auth.middleware.ts       # Token check and role check
    │   ├── error.middleware.ts      # 404 handler and central error handler
    │   └── index.d.ts               # Adds req.user to the Express Request type
    ├── types/
    │   └── index.ts                 # Role type and USER_ROLE constants
    ├── utils/
    │   ├── AppError.ts              # Error class with a status code
    │   ├── isValidId.ts             # Checks that a route id is a valid number
    │   └── sendResponse.ts          # Success and error response helper
    └── modules/
        ├── auth/                    # signup and login
        ├── event/                   # create, list, get, update, delete events
        └── booking/                 # book, my bookings, cancel booking
```

Each module has `route → controller → service`. Validation is written by hand inside the `*.validation.ts` file of each module.

---

## Getting Started

### 1. Install

```bash
npm install
```

### 2. Environment variables

```bash
cp .env.example .env
```

| Variable | Example | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | `postgresql://user:password@host/dbname?sslmode=require` | PostgreSQL connection string (Neon) |
| `JWT_SECRET` | `your_secret` | Secret key for signing tokens |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `PORT` | `5000` | Port for local development (also required on Vercel) |

The app stops with a clear message if any of these is missing. Never commit `.env`.

### 3. Run locally

```bash
npm run dev     # starts the server and restarts on file changes
npm run build   # compiles TypeScript to dist/
```

On startup the three tables (`users`, `events`, `bookings`) are created if they do not exist.

---

## Database

- **users**: `id`, `name`, `email` (unique), `password` (hashed, never returned), `role` (`attendee` or `organizer`), `created_at`, `updated_at`
- **events**: `id`, `title`, `description`, `category`, `date`, `location`, `total_seats` (> 0), `available_seats` (0 to `total_seats`), `price` (≥ 0, 2 decimal places), `organizer_id`, `created_at`, `updated_at`
- **bookings**: `id`, `event_id` (deleted together with its event), `attendee_id`, `tickets_booked` (> 0), `total_price` (2 decimal places), `status` (`confirmed` or `cancelled`), `created_at`, `updated_at`

Rules such as `CHECK`, `UNIQUE`, `NOT NULL` and foreign keys are enforced by the database.

---

## Roles

| Role | Can do |
| :--- | :--- |
| **attendee** | Sign up, log in, browse and search events, book tickets, see own bookings, cancel own bookings |
| **organizer** | Everything an attendee can do, except booking their own events (`403`). Create, update and delete own events |

---

## Authentication

- Login returns a JWT with the payload `{ "id": <user id>, "role": "<role>" }`.
- Send it in the `Authorization` header. Both forms are accepted:
  - `Authorization: Bearer <token>`
  - `Authorization: <token>`
- Missing, malformed, expired or invalid token → `401`.
- Valid token but the wrong role → `403`.

---

## Response Format

Success:

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "total_seats", "message": "Total seats must be greater than 0" }]
}
```

`errors` appears only for validation failures. Stack traces and database errors are never sent to the client.

### Status Codes

| Code | Meaning |
| :--- | :--- |
| `200` | Success (read, update, delete, cancel) |
| `201` | Created |
| `400` | Validation error, invalid id, or a business rule was broken |
| `401` | Missing or invalid token, or wrong login details |
| `403` | Wrong role, or not the owner |
| `404` | Not found, or unknown route |
| `409` | Duplicate email, or booking already cancelled |
| `500` | Unexpected server error |

---

## API Endpoints

Base path: `/api/v1`

| # | Method | Path | Access |
| :--- | :--- | :--- | :--- |
| 1 | `POST` | `/auth/signup` | Public |
| 2 | `POST` | `/auth/login` | Public |
| 3 | `POST` | `/events` | Organizer |
| 4 | `GET` | `/events` | Public |
| 5 | `GET` | `/events/:id` | Public |
| 6 | `PATCH` | `/events/:id` | Organizer (owner only) |
| 7 | `DELETE` | `/events/:id` | Organizer (owner only) |
| 8 | `POST` | `/bookings` | Attendee or organizer |
| 9 | `GET` | `/bookings` | Any logged-in user (own bookings) |
| 10 | `PATCH` | `/bookings/:id/cancel` | Any logged-in user (own booking) |

---

### 1. Sign Up

`POST /api/v1/auth/signup` · Public

Request:

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional. It defaults to `attendee`. Allowed values: `attendee`, `organizer`.

Success `201`:

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` validation · `409` email already registered

---

### 2. Log In

`POST /api/v1/auth/login` · Public

Request:

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Success `200`:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation · `401` invalid email or password (same message for both cases)

---

### 3. Create Event

`POST /api/v1/events` · Organizer · `Authorization` header required

Request:

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

The organizer is taken from the token. `available_seats` starts equal to `total_seats`.

Success `201`:

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` validation (including price with more than 2 decimal places) · `401` · `403` not an organizer

---

### 4. Get All Events

`GET /api/v1/events` · Public

Optional query: `?search=<text>` searches the title and description, ignoring case. Without it, all events are returned, newest first.

Success `200`:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

No match returns `200` with `"data": []`.

---

### 5. Get Single Event

`GET /api/v1/events/:id` · Public

Success `200`: the same fields as above, plus the organizer:

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "...": "...",
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    }
  }
}
```

Errors: `400` invalid id · `404` event not found

---

### 6. Update Event

`PATCH /api/v1/events/:id` · Organizer, owner only · `Authorization` header required

Only the fields you send are changed: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. At least one of them is required.

Request:

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Seat rule: when `total_seats` changes, `available_seats = new total_seats − confirmed tickets`. If the new total is lower than the tickets already sold, the request fails with `400` and nothing changes.

Success `200`: the updated event, with the same fields as the create response.

Errors: `400` validation, empty body, or total below tickets sold · `401` · `403` not the owner · `404` event not found

---

### 7. Delete Event

`DELETE /api/v1/events/:id` · Organizer, owner only · `Authorization` header required

An event that has any confirmed booking cannot be deleted. Its cancelled bookings are removed with it.

Success `200`:

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Errors: `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

### 8. Book Tickets

`POST /api/v1/bookings` · Attendee or organizer · `Authorization` header required

Request:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Checks, in this order:
1. Event not found → `404`
2. Organizer booking their own event → `403`
3. Event date already passed → `400`
4. Not enough seats → `400` ("Insufficient available seats for this event")

Then `total_price = price × tickets_booked`, seats are reduced, and the booking is saved as `confirmed`. This runs in one transaction with a row lock, so overbooking cannot happen under concurrent requests.

Success `201`:

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

Errors: `400` validation, insufficient seats, or event already passed · `401` · `403` own event · `404` event not found

---

### 9. My Bookings

`GET /api/v1/bookings` · Any logged-in user · `Authorization` header required

Returns only the caller's bookings, newest first.

Success `200`:

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

No bookings returns `200` with `"data": []`.

Errors: `401`

---

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` · Any logged-in user, own booking only · `Authorization` header required

Checks, in this order:
1. Booking not found → `404`, belongs to someone else → `403`
2. Already cancelled → `409`
3. Event date already passed → `400`

Then the status becomes `cancelled`, the event's `available_seats` increases by `tickets_booked`, and `updated_at` is refreshed on both rows, all in one transaction.

Success `200`: the cancelled booking, with the same fields as the booking response.

Errors: `400` invalid id or event already passed · `401` · `403` not your booking · `404` not found · `409` already cancelled

---

## Deployment on Vercel

This project uses Vercel's zero-configuration Express support. No `vercel.json` is needed.

1. Push the project to a private GitHub repository.
2. In Vercel, click **Add New → Project**, choose the repository, and deploy with the default settings.
3. Under **Settings → Environment Variables**, add `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` and `PORT`. Never upload `.env`.
4. Redeploy after adding the variables.

Vercel loads `src/app.ts`, which exports the Express app. The three tables are created automatically on the first request.

---

## Live Links

- **Live API:** _to be added_
- **GitHub:** _to be added_
