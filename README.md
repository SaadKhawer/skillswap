<<<<<<< HEAD
# SkillSwap 🎓
### Learn Together. Grow Together. Exchange Skills.
=======
# SkillSwap – Student Skill Exchange Platform
>>>>>>> 7fc1af9 (update skillswap feature)

<p align="center">
  <strong>A Peer-to-Peer Skill Exchange Platform for University Students</strong>
  <br />
  Share your knowledge, discover new abilities, and grow together — without spending money.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/NestJS-10-E0234E?style=for-the-badge&logo=nestjs&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-Ready-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white" />
</p>

<<<<<<< HEAD
---
=======
Students create academic profiles, list the skills they can teach, set personal learning goals, receive personalized AI skill recommendations (via Google Gemini), discover compatible peers through an explainable matching engine, negotiate skill swaps via exchange requests, coordinate in real time over WebSocket chat, meet in auto-generated Jitsi video sessions or in-person campus sessions, receive real email notifications (via Nodemailer), and leave verified peer reviews. Administrators oversee users, categories, exchanges, moderation reports, analytics, and audit logs from a dedicated Admin Portal.
>>>>>>> 7fc1af9 (update skillswap feature)

## 🌟 About the Project

<<<<<<< HEAD
**SkillSwap** is a full-stack student skill exchange platform designed to make peer-to-peer learning more accessible, collaborative, and affordable.
=======
- **Authentication & Security**
  - JWT access tokens (`15m`) + hashed refresh token rotation (`7d`)
  - Bcrypt password hashing (`12` rounds), forgot/reset password emails, and authenticated password change
  - Role-based access control (`STUDENT` / `ADMIN`), rate limiting, and global DTO validation
- **Student Dashboard & AI Skill Suggestions (Gemini API)**
  - Real PostgreSQL metrics (skills offered, active exchanges, pending requests, completed sessions, learning goals)
  - Weekly activity chart (`Recharts`), progress rings, upcoming session calendar, quick actions, and Light/Dark mode
  - **AI Skill Suggestions** powered by Google Gemini (`@google/generative-ai`), persisted in PostgreSQL (`ai_suggestions` table) with refresh and dismiss actions
- **Discovery & Smart Skill Matching**
  - Explore Skills and Find Students pages with search, category, proficiency level, university, location filters, and URL query sync
  - Explainable matching algorithm scoring reciprocal matches, proficiency alignment, campus synergy, and schedule availability
- **Exchange Request Lifecycle**
  - Send, accept, reject, cancel, and complete bilateral skill exchange requests with transaction-safe state validation and duplicate prevention
- **Real-Time Messaging, Notifications & Email Alerts (Nodemailer)**
  - Socket.IO gateway for 1-to-1 messaging, online presence, read receipts, and unread counts
  - Persistent in-app notifications with real-time delivery + HTML email alerts via **Nodemailer** for exchange requests, acceptances/declines, session scheduling/updates/cancellations, reviews, and password resets
  - User email opt-in toggle and PostgreSQL delivery audit log (`email_logs` table) in Settings
- **Video Sessions (Jitsi Meet) & Peer Reviews**
  - Schedule, reschedule, cancel, or mark teaching/learning sessions completed (`ONLINE` or `IN_PERSON`)
  - **Automatic Jitsi Meet Integration**: Online sessions auto-generate a unique Jitsi room slug & link (`https://meet.jit.si/skillswap-...`) with embedded in-app video call support (zero API key required)
  - 1–5 star ratings and comments on completed sessions with real database-computed averages and abuse reporting
- **Admin Portal (`/admin`)**
  - Separate admin authentication, wavy teal sidebar UI, Light/Dark theme, student suspend/activate controls, skill category CRUD, moderation report resolution, Recharts analytics, CSV exports, and `AdminAuditLog` trail
>>>>>>> 7fc1af9 (update skillswap feature)

Every student has something valuable to teach and something new to learn. SkillSwap connects students who can help each other through a reciprocal skill exchange system.

<<<<<<< HEAD
Instead of paying for courses or tutoring, students exchange their knowledge directly.
=======
| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite, React Router |
| Styling & UI | Tailwind CSS, Radix UI primitives, Lucide Icons, Recharts |
| Backend | NestJS 10, Node.js, TypeScript |
| Database | PostgreSQL (via Prisma ORM — 17 models) |
| Auth | JWT (`passport-jwt`), `bcrypt` |
| Video Sessions | Jitsi Meet (auto-generated rooms + embedded iframe) |
| AI Integration | Google Gemini API (`@google/generative-ai`) |
| Email Delivery | Nodemailer SMTP |
| Real-time | Socket.IO (`@nestjs/platform-socket.io`, `socket.io-client`) |
| API Docs | OpenAPI / Swagger UI |
| Testing | Jest, `@nestjs/testing`, `ts-jest` |
>>>>>>> 7fc1af9 (update skillswap feature)

For example:
- A student teaches **Python** and learns **Graphic Design**.
- Another student shares **Web Development** knowledge and learns **Video Editing**.
- Students discover compatible learning partners based on skills, proficiency, and availability.

SkillSwap transforms individual knowledge into a collaborative learning community.

## ✨ Key Features

### 👤 Authentication & Security
- Secure student registration and login.
- JWT-based authentication with refresh token rotation.
- Bcrypt password hashing.
- Forgot and reset password functionality.
- Role-based access control (Student / Admin).
- Rate limiting and request validation.

### 📊 Student Dashboard
- Personalized student dashboard.
- Learning activity visualization.
- Progress tracking and statistics.
- Upcoming learning sessions.
- Active exchanges and pending requests.
- Light and Dark theme support.

### 🔍 Explore & Discover
- Browse skills offered by other students.
- Search and filter students by skills.
- Filter by category, proficiency, university, and location.
- Discover potential learning partners.

### 🤝 Smart Skill Matching
- Intelligent matching based on reciprocal skills.
- Proficiency-level compatibility.
- University and campus compatibility.
- Schedule availability consideration.
- Explainable matching scores.

### 🔄 Skill Exchange Management
- Send and receive exchange requests.
- Accept or reject requests.
- Cancel existing requests.
- Track exchange progress.
- Complete bilateral skill exchanges.
- Prevent duplicate exchange requests.

### 💬 Real-Time Messaging
- One-to-one student conversations.
- Real-time messaging using Socket.IO.
- Online presence indicators.
- Message read receipts.
- Unread message counts.

### 📅 Learning Sessions
- Schedule learning sessions.
- Reschedule or cancel sessions.
- Online and in-person meeting options.
- Meeting links for online sessions.
- Track session completion.

### ⭐ Reviews & Ratings
- Submit reviews after completed sessions.
- Rate learning experiences from 1 to 5 stars.
- Display student ratings.
- Report inappropriate reviews.

### 🔔 Notifications
- Real-time notifications.
- Exchange request updates.
- Session-related notifications.
- Unread notification indicators.
- Mark notifications as read.

### 🛡️ Admin Portal
A dedicated administration dashboard for platform management.

- Student management and account moderation.
- Suspend and activate student accounts.
- Skill category management.
- Exchange monitoring.
- User and content reports.
- Platform analytics and visual reports.
- CSV data exports.
- Administrative audit logs.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS |
| UI Components | Radix UI, Lucide Icons |
| Charts | Recharts |
| Backend | Node.js, NestJS 10 |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, Passport, Bcrypt |
| Real-Time Communication | Socket.IO |
| API Documentation | Swagger / OpenAPI |
| Testing | Jest, ts-jest |
| Routing | React Router |

---

## 🏗️ Project Architecture

SkillSwap follows a modular full-stack architecture that separates frontend, backend, and database responsibilities.

```text
                    ┌──────────────────────┐
                    │      Students        │
                    │   Admin / Users      │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │    React Frontend    │
                    │    TypeScript        │
                    │    Tailwind CSS      │
                    └──────────┬───────────┘
                               │
                         REST API / WS
                               │
                               ▼
                    ┌──────────────────────┐
                    │     NestJS API       │
                    │                      │
                    │ Authentication       │
                    │ Skill Management     │
                    │ Matching Engine      │
                    │ Exchange Requests    │
                    │ Messaging            │
                    │ Sessions             │
                    │ Administration       │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │     Prisma ORM       │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │     PostgreSQL       │
                    │      Database       │
                    └──────────────────────┘
```

## 📁 Project Structure

```text
SkillSwap/
│
├── backend/
│   ├── prisma/
<<<<<<< HEAD
│   │   ├── migrations/
│   │   └── schema.prisma
│   │
│   └── src/
│       ├── common/
│       ├── modules/
│       │   ├── admin/
│       │   ├── auth/
│       │   ├── categories/
│       │   ├── dashboard/
│       │   ├── exchange-requests/
│       │   ├── explore/
│       │   ├── learning-goals/
│       │   ├── matching/
│       │   ├── messaging/
│       │   ├── notifications/
│       │   ├── profile/
│       │   ├── reports/
│       │   ├── reviews/
│       │   ├── sessions/
│       │   └── skills/
│       │
│       └── main.ts
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── hooks/
│       ├── layouts/
│       ├── lib/
│       ├── pages/
│       ├── styles/
│       ├── types/
│       └── App.tsx
│
├── package.json
└── README.md
=======
│   │   └── schema.prisma         # PostgreSQL schema (17 models)
│   └── src/
│       ├── main.ts               # Nest bootstrap, CORS, validation, Swagger
│       ├── common/
│       │   ├── email/            # Global Nodemailer EmailService + EmailLog persistence
│       │   ├── filters/          # Global exception filter
│       │   ├── guards/           # Rate-limit guard
│       │   └── prisma/           # Prisma service
│       ├── scripts/              # Admin creation script (create-admin.ts)
│       └── modules/
│           ├── admin/            # Admin moderation, analytics, audit logs, CSV export
│           ├── ai/               # Gemini AI skill suggestions module
│           ├── auth/             # Register, login, refresh, logout, reset/change password
│           ├── categories/       # Skill categories
│           ├── dashboard/        # Student dashboard aggregates
│           ├── exchange-requests/# Bilateral exchange request workflow
│           ├── explore/          # Public student & skill directory search
│           ├── learning-goals/   # Student learning goal management
│           ├── matching/         # Explainable recommendation engine
│           ├── messaging/        # Conversations, messages, Socket.IO gateway
│           ├── notifications/    # Persistent + real-time notifications
│           ├── profile/          # Student profile, avatar upload & email preferences
│           ├── reports/          # User & content reporting
│           ├── reviews/          # Session ratings, comments, moderation
│           ├── sessions/         # Session scheduling, Jitsi rooms & lifecycle
│           └── skills/           # Skill catalog & user offered skills
└── frontend/
    ├── .env.example              # Frontend environment template
    ├── eslint.config.js          # ESLint 9 configuration
    ├── tailwind.config.ts        # Theme tokens & dark mode config
    ├── vite.config.ts            # Vite dev server & API/WS proxy
    └── src/
        ├── App.tsx               # Student & Admin route map
        ├── components/           # Reusable UI, AI cards, Jitsi player, charts, dialogs
        ├── hooks/                # useAuth, useSocket, useTheme
        ├── layouts/              # Curved Student layout & wavy Admin layout
        ├── lib/                  # API client, constants, helpers
        ├── pages/                # 26 student pages + 9 admin pages
        └── types/                # Shared TypeScript interfaces
>>>>>>> 7fc1af9 (update skillswap feature)
```

---

## ⚙️ Installation & Setup

Follow these steps to run SkillSwap locally.

### Prerequisites

Make sure you have installed:

- Node.js 18 or higher.
- npm 9 or higher.
- PostgreSQL 14 or higher.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/SaadKhawer/skillswap.git
```

```bash
cd skillswap
```

### 2. Install Dependencies

Run the following command from the project root:

```bash
npm run install:all
```

### 3. Configure PostgreSQL

Create a PostgreSQL database:

```sql
CREATE DATABASE skillswap;
```

### 4. Configure Environment Variables

Create environment files from the provided examples.

**Backend:**

```bash
cp backend/.env.example backend/.env
```

**Frontend:**

```bash
cp frontend/.env.example frontend/.env
```

Configure your backend `.env` file:

<<<<<<< HEAD
```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/skillswap?schema=public"
=======
| Variable | Description | Example Placeholder |
|----------|-------------|---------------------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:your_password@localhost:5432/skillswap?schema=public` |
| `JWT_SECRET` | Secret for signing 15m access tokens | `replace-with-long-random-secret` |
| `JWT_EXPIRATION` | Access token TTL | `15m` |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens | `replace-with-another-long-random-secret` |
| `JWT_REFRESH_EXPIRATION` | Refresh token TTL | `7d` |
| `PORT` | Backend HTTP/WS server port | `3000` |
| `NODE_ENV` | Runtime environment | `development` |
| `FRONTEND_URL` | Allowed CORS origin & email CTA base URL | `http://localhost:5173` |
| `UPLOAD_DIR` | Local upload directory | `./uploads` |
| `MAX_FILE_SIZE` | Max upload size in bytes | `5242880` |
| `GEMINI_API_KEY` | Google AI Studio API key (optional; enables Gemini AI suggestions) | `AIza...` |
| `GEMINI_MODEL` | Gemini model ID | `gemini-2.5-flash` |
| `SMTP_HOST` | SMTP host for Nodemailer | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port (`587` STARTTLS, `465` SSL) | `587` |
| `SMTP_SECURE` | Use TLS (`true` for port 465) | `false` |
| `SMTP_USER` | SMTP username / Gmail address | `your_email@gmail.com` |
| `SMTP_PASS` | SMTP password / Gmail App Password | `your_app_password` |
| `SMTP_FROM` | Sender header shown in recipients' inbox | `SkillSwap <noreply@skillswap.app>` |

> **Notes:**
> - **Jitsi Meet Video Sessions**: Completely free and ready out of the box — no API key required.
> - **Gmail SMTP Setup**: If using Gmail with 2-Step Verification, generate a 16-character **App Password** under Google Account -> Security -> App passwords and use it as `SMTP_PASS`.
> - **Gemini AI Setup**: Generate a free API key from [Google AI Studio](https://aistudio.google.com/apikey) and set `GEMINI_API_KEY`. When omitted, SkillSwap cleanly falls back to catalog-based recommendations.
>>>>>>> 7fc1af9 (update skillswap feature)

JWT_SECRET="your-access-token-secret"
JWT_EXPIRATION="15m"

JWT_REFRESH_SECRET="your-refresh-token-secret"
JWT_REFRESH_EXPIRATION="7d"

PORT=3000
NODE_ENV=development
FRONTEND_URL="http://localhost:5173"

UPLOAD_DIR="./uploads"
MAX_FILE_SIZE=5242880
```

**Important:** Replace the placeholder database credentials and secrets with your own values. Never upload actual `.env` files or private credentials to GitHub.

### 5. Configure Prisma

Navigate to the backend:

```bash
cd backend
```

Validate the Prisma schema:

```bash
npx prisma validate
<<<<<<< HEAD
=======
npx prisma generate
npx prisma migrate dev
>>>>>>> 7fc1af9 (update skillswap feature)
```

Generate Prisma Client:

```bash
npx prisma generate
```

Apply database migrations:

```bash
npx prisma migrate dev
```

Return to the project root:

```bash
cd ..
```

### 6. Start the Application

Run both frontend and backend:

```bash
npm run dev
```

Your application should now be available at:

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:3000 |
| Swagger API Docs | http://localhost:3000/api/docs |

---

## 🧪 Testing

SkillSwap uses Jest and TypeScript tooling for backend testing and frontend verification.

**Backend Unit Tests:**

```bash
cd backend
npm test
```

**Backend Build:**

```bash
npm run build
```

**Frontend Linting:**

<<<<<<< HEAD
```bash
cd frontend
npm run lint
```

**Frontend Production Build:**

```bash
npm run build
```

---

## 🔐 Security

Security is an important part of SkillSwap.

The platform includes:

- JWT-based authentication.
- Hashed passwords using Bcrypt.
- Refresh token rotation.
- Role-based authorization.
- Input validation.
- Rate limiting.
- Protected application routes.

Never commit environment files, database passwords, API secrets, or private credentials.

---

## 🚀 Future Improvements

Potential improvements for future development include:

- AI-powered personalized learning recommendations.
- Video calling for online learning sessions.
- Advanced student reputation and achievement system.
- Mobile application for Android and iOS.
- Advanced learning analytics.
- Group-based skill exchange communities.
- Gamification with badges and learning milestones.

---

## 🎯 Project Goals

SkillSwap aims to:

1. Encourage collaborative learning among university students.
2. Make skill development more affordable and accessible.
3. Connect students with compatible learning partners.
4. Build a knowledge-sharing community.
5. Promote practical learning through peer interaction.

---

## 👨‍💻 Author

**Muhammad Saad**

Computer Science Student | Full-Stack Developer | AI/ML Enthusiast

GitHub: [@SaadKhawer](https://github.com/SaadKhawer)

---

## 📄 License

This project is developed as an academic full-stack web development project.

---

<p align="center">
  <strong>SkillSwap — Your Skills Have Value. Share Them.</strong>
  <br />
  Made with ❤️ for collaborative learning.
</p>
=======
- **`Prisma P1000: Authentication failed against database server`**
  Ensure your PostgreSQL username/password in `backend/.env` (`DATABASE_URL`) matches your local PostgreSQL instance and that the `skillswap` database exists.
- **`Port 3000 or 5173 already in use`**
  Change `PORT` in `backend/.env` or stop the conflicting process before starting `npm run dev`.
- **WebSocket connection fails in development**
  Ensure the backend is running on port `3000` (or update `vite.config.ts` / `VITE_WS_URL`) and that you are logged in with a valid JWT token.
>>>>>>> 7fc1af9 (update skillswap feature)
