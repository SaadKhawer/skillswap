<<<<<<< HEAD
# SkillSwap – Student Skill Exchange Platform

SkillSwap is a full-stack university skill exchange platform where students teach skills they know and learn new skills from peers in return — completely without monetary transactions.

## Overview

Students create academic profiles, list the skills they can teach, set personal learning goals, discover compatible peers through an explainable matching engine, negotiate skill swaps via exchange requests, coordinate in real time over WebSocket chat, schedule online or in-person sessions, and leave verified peer reviews. Administrators oversee users, categories, exchanges, moderation reports, analytics, and audit logs from a dedicated Admin Portal.

## Features

- **Authentication & Security**
  - JWT access tokens (`15m`) + hashed refresh token rotation (`7d`)
  - Bcrypt password hashing (`12` rounds), forgot/reset password flow, and authenticated password change
  - Role-based access control (`STUDENT` / `ADMIN`), rate limiting, and global DTO validation
- **Student Dashboard & Profiles**
  - Real PostgreSQL metrics (skills offered, active exchanges, pending requests, completed sessions, learning goals)
  - Weekly activity chart (`Recharts`), progress rings, upcoming session calendar, quick actions, and Light/Dark mode
  - Customizable student profile with university, department, semester, bio, social links, offered skills, and learning goals
- **Discovery & Smart Skill Matching**
  - Explore Skills and Find Students pages with search, category, proficiency level, university, location filters, and URL query sync
  - Explainable matching algorithm scoring reciprocal matches, proficiency alignment, campus synergy, and schedule availability
- **Exchange Request Lifecycle**
  - Send, accept, reject, cancel, and complete bilateral skill exchange requests with transaction-safe state validation and duplicate prevention
- **Real-Time Messaging & Notifications**
  - Socket.IO gateway for 1-to-1 messaging, online presence, read receipts, and unread counts
  - Persistent in-app notifications with real-time delivery, unread badges, and mark-as-read actions
- **Session Scheduling & Peer Reviews**
  - Schedule, reschedule, cancel, or mark teaching/learning sessions completed (`ONLINE` with meeting link or `IN_PERSON`)
  - 1–5 star ratings and comments on completed sessions with real database-computed averages and abuse reporting
- **Admin Portal (`/admin`)**
  - Separate admin authentication, wavy teal sidebar UI, Light/Dark theme, student suspend/activate controls, skill category CRUD, moderation report resolution, Recharts analytics, CSV exports, and `AdminAuditLog` trail

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite, React Router |
| Styling & UI | Tailwind CSS, Radix UI primitives, Lucide Icons, Recharts |
| Backend | NestJS 10, Node.js, TypeScript |
| Database | PostgreSQL (via Prisma ORM) |
| Auth | JWT (`passport-jwt`), `bcrypt` |
| Real-time | Socket.IO (`@nestjs/platform-socket.io`, `socket.io-client`) |
| API Docs | OpenAPI / Swagger UI |
| Testing | Jest, `@nestjs/testing`, `ts-jest` |

## Folder Structure

```text
SkillSwap/
├── package.json                  # Root orchestration scripts
├── README.md
├── backend/
│   ├── .env.example              # Backend environment template
│   ├── jest.config.js            # Jest configuration
│   ├── prisma/
│   │   └── schema.prisma         # PostgreSQL schema (15 models)
│   └── src/
│       ├── main.ts               # Nest bootstrap, CORS, validation, Swagger
│       ├── common/               # Prisma service, exception filters, rate-limit guard
│       ├── scripts/              # Admin creation script (create-admin.ts)
│       └── modules/
│           ├── admin/            # Admin moderation, analytics, audit logs, CSV export
│           ├── auth/             # Register, login, refresh, logout, reset/change password
│           ├── categories/       # Skill categories
│           ├── dashboard/        # Student dashboard aggregates
│           ├── exchange-requests/# Bilateral exchange request workflow
│           ├── explore/          # Public student & skill directory search
│           ├── learning-goals/   # Student learning goal management
│           ├── matching/         # Explainable recommendation engine
│           ├── messaging/        # Conversations, messages, Socket.IO gateway
│           ├── notifications/    # Persistent + real-time notifications
│           ├── profile/          # Student profile read/update
│           ├── reports/          # User & content reporting
│           ├── reviews/          # Session ratings, comments, moderation
│           ├── sessions/         # Session scheduling & lifecycle
│           └── skills/           # Skill catalog & user offered skills
└── frontend/
    ├── .env.example              # Frontend environment template
    ├── eslint.config.js          # ESLint 9 configuration
    ├── tailwind.config.ts        # Theme tokens & dark mode config
    ├── vite.config.ts            # Vite dev server & API/WS proxy
    └── src/
        ├── App.tsx               # Student & Admin route map
        ├── components/           # Reusable UI, charts, dialogs, route guards
        ├── hooks/                # useAuth, useSocket, useTheme
        ├── layouts/              # Curved Student layout & wavy Admin layout
        ├── lib/                  # API client, constants, helpers
        ├── pages/                # 26 student pages + 9 admin pages
        └── types/                # Shared TypeScript interfaces
```

## Installation & Setup

### Prerequisites

- **Node.js** 18+ and **npm** 9+
- **PostgreSQL** 14+ running locally or remotely

### 1. Install Dependencies

From the repository root (`SkillSwap/`):

```bash
npm run install:all
```

### 2. PostgreSQL Setup

Create a PostgreSQL database named `skillswap`:

```sql
CREATE DATABASE skillswap;
```

### 3. Environment Variables

Copy the example environment templates and replace the placeholder values with your local credentials:

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend (optional in dev; defaults to Vite proxy '/api' and '/ws')
cp frontend/.env.example frontend/.env
```

#### Backend (`backend/.env`)

| Variable | Description | Example Placeholder |
|----------|-------------|---------------------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:your_password@localhost:5432/skillswap?schema=public` |
| `JWT_SECRET` | Secret for signing 15m access tokens | `replace-with-long-random-secret` |
| `JWT_EXPIRATION` | Access token TTL | `15m` |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens | `replace-with-another-long-random-secret` |
| `JWT_REFRESH_EXPIRATION` | Refresh token TTL | `7d` |
| `PORT` | Backend HTTP/WS server port | `3000` |
| `NODE_ENV` | Runtime environment | `development` |
| `FRONTEND_URL` | Allowed CORS origin | `http://localhost:5173` |
| `UPLOAD_DIR` | Local upload directory | `./uploads` |
| `MAX_FILE_SIZE` | Max upload size in bytes | `5242880` |

#### Frontend (`frontend/.env`)

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_URL` | REST API base URL (`/api` uses Vite dev proxy) | `/api` |
| `VITE_WS_URL` | Socket.IO URL (`/ws` uses Vite dev proxy) | `/ws` |

### 4. Prisma Client & Database Migrations

Generate Prisma Client and apply migrations to PostgreSQL:

```bash
cd backend
npx prisma validate
npx prisma generate
npx prisma migrate dev --name init
```

Optional — create an administrator account for `/admin`:

```bash
cd backend
npm run admin:create
```

### 5. Running the Application

From the root directory (`SkillSwap/`), run both servers concurrently:

```bash
npm run dev
```

Or run them in separate terminals:

```bash
# Terminal 1 – Backend (http://localhost:3000)
npm run dev:backend

# Terminal 2 – Frontend (http://localhost:5173)
npm run dev:frontend
```

## API Documentation

Once the backend is running, interactive Swagger documentation is available at:

- **Swagger UI**: `http://localhost:3000/api/docs`

All backend endpoints are prefixed with `/api`.

## Testing & Verification

Run backend unit tests (Jest), type-checking, builds, and frontend linting:

```bash
# Backend unit tests
cd backend && npm test

# Backend TypeScript build
cd backend && npm run build

# Frontend lint & production build
cd frontend && npm run lint && npm run build
```

## Troubleshooting

- **`Prisma P1000: Authentication failed against database server`**
  Ensure your PostgreSQL username/password in `backend/.env` (`DATABASE_URL`) matches your local PostgreSQL instance and that the `skillswap` database exists.
- **`Port 3000 or 5173 already in use`**
  Change `PORT` in `backend/.env` or stop the conflicting process before starting `npm run dev`.
- **WebSocket connection fails in development**
  Ensure the backend is running on port `3000` (or update `vite.config.ts` / `VITE_WS_URL`) and that you are logged in with a valid JWT token.
=======
# skillswap
A full-stack peer-to-peer skill exchange platform for university students — teach what you know, learn what you don't. Built with React, NestJS, PostgreSQL, Socket.IO, and Prisma.
>>>>>>> a35260337450c240379bf3c7402c3aac9ef4162f
