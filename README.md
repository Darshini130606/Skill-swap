# SkillSwap

SkillSwap is a peer-to-peer skill exchange platform built with HTML, CSS, vanilla JavaScript, Node.js, Express.js, MySQL, JWT, bcryptjs, Socket.IO, and PDFKit.

## What Works

- Pending registration with admin approval
- JWT authentication and bcrypt password hashing
- Learner, mentor, and admin role authorization
- Profile editing with profile photos and certificate uploads
- Skill creation plus offered/wanted skill management
- Smart match suggestions from offered and wanted skills
- Exchange request lifecycle: pending, accepted, rejected, cancelled, completed
- Session scheduling and status tracking
- Real-time chat plus persisted chat history
- Reviews, ratings, XP, badges, and mentor leaderboard
- Admin analytics and pending user approval
- MySQL schema with foreign keys, indexes, and seed data

## Project Structure

```text
skillswap/
  frontend/
  backend/
  database/
  uploads/
  README.md
  .env.example
  ecosystem.config.js
```

## Database

The project uses the existing MySQL database `intern2_db`.

Import the schema:

```bash
mysql -u intern2db -p intern2_db < database/skillswap.sql
```

Password:

```text
Intern2@321
```

All tables start with `ss_`.

Seed logins:

- Admin email: `admin@skillswap.local`
- Mentor email: `aarav@example.com`
- Learner email: `diya@example.com`
- Password for seeded users: `password`

## Local Setup

```bash
copy .env.example .env
cd backend
npm install
node server.js
```

The backend runs on:

```text
http://localhost:5066/api
```

The frontend is served by the same command on:

```text
http://localhost:3066
```

The frontend defaults to `http://localhost:5066/api`. To override it in the browser:

```js
localStorage.setItem('skillswap_api', 'http://localhost:5066/api')
```

Then reload the page.

## REST API Overview

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/verify-email`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/users/me`
- `PUT /api/users/me`
- `GET /api/users`
- `PATCH /api/users/:id/approve`
- `GET /api/skills`
- `POST /api/skills`
- `GET /api/skills/categories`
- `GET /api/skills/trending`
- `POST /api/skills/mine`
- `DELETE /api/skills/mine/:skillId`
- `GET /api/matches/suggestions`
- `POST /api/exchanges`
- `GET /api/exchanges`
- `PATCH /api/exchanges/:id/status`
- `POST /api/sessions`
- `GET /api/sessions/calendar`
- `PATCH /api/sessions/:id`
- `GET /api/chat/exchange/:exchangeId`
- `GET /api/chat/logs`
- `POST /api/reviews`
- `GET /api/reviews/top-mentors`
- `GET /api/reviews/leaderboard`
- `POST /api/certificates/generate`
- `GET /api/certificates`
- `GET /api/dashboard/user`
- `GET /api/dashboard/admin`

## Socket.IO Events

- Client emits `chat:join`, `chat:typing`, `chat:message`, `chat:read`
- Server emits `chat:message`, `chat:typing`, `chat:read`, `presence:online`, `presence:offline`, `notification:new`

## PM2

```bash
cd skillswap
npm --prefix backend install --omit=dev
pm2 start ecosystem.config.js
```
