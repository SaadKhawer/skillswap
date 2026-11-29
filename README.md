# SkillSwap 🎓
### Learn Together. Grow Together. Exchange Skills.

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

---

## 🌟 About the Project

**SkillSwap** is a full-stack student skill exchange platform designed to make peer-to-peer learning more accessible, collaborative, and affordable.

Every student has something valuable to teach and something new to learn. SkillSwap connects students who can help each other through a reciprocal skill exchange system.

Instead of paying for courses or tutoring, students exchange their knowledge directly.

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

```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/skillswap?schema=public"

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
