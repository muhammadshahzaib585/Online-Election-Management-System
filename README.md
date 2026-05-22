<div align="center">

# 🗳️ SecureVote — Online Election Management System

### A full-stack, role-based online election management platform with anonymous voting, real-time results, audit trails, and PDF ballot receipts.

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

<br />

> **🚀 Zero-config demo mode included!** Clone, install, run — no database setup needed. The app runs fully offline with seeded demo data using `localStorage`.

</div>

---

## 📸 Screenshots

<div align="center">

| Landing Page | Login Page |
|:---:|:---:|
| ![Landing Page](assets/landing-page.png) | ![Login Page](assets/login-page.png) |

| Admin Dashboard | Creator Dashboard |
|:---:|:---:|
| ![Admin Dashboard](assets/admin-dashboard.png) | ![Creator Dashboard](assets/creator-dashboard.png) |

| Voting Booth |
|:---:|
| ![Voting Page](assets/voting-page.png) |

</div>

---

## ✨ Key Features

### 🔐 Authentication & Authorization
- **Email/Password** signup & login with Supabase Auth
- **Role-based access control** — Super Admin, Election Creator, Voter
- **Protected routes** with automatic redirects based on user role
- **Forgot / Reset password** flow
- **Creator approval workflow** — creators must be approved by admin before they can host elections

### 🗳️ Election Management
- **Create, edit, publish** elections with full metadata (title, description, category, dates, voter limits)
- **Candidate management** — add candidates with photos, designations, and manifestos
- **Voter registration** system with approval/rejection flow
- **Election lifecycle** — Draft → Upcoming → Active → Completed (auto-managed)
- **Voter list locking** — freeze registrations before voting begins

### 🔒 Secure Anonymous Voting
- **Secret ballot key** system — each voter receives a unique polling token
- **Zero-knowledge voting** — votes are decoupled from voter identity in the database
- **One-vote enforcement** — secret keys are single-use and marked after casting
- **hCaptcha integration** for bot prevention
- **Confirmation modal** before final ballot submission
- **Confetti celebration** 🎉 on successful vote cast

### 📊 Real-Time Results & Analytics
- **Live bar charts** powered by Recharts showing vote distribution
- **Winner declaration** with animated trophy card on completed elections
- **Voter demographics** panel — registered count, ballots submitted, capacity progress
- **Countdown timers** — real-time tickers for active/upcoming elections

### 📄 PDF Ballot Receipt
- **Downloadable PDF receipt** after voting with:
  - Transaction hash
  - Masked voter key
  - Timestamp
  - Verification seal
- **Privacy-preserving** — receipt does NOT reveal candidate selection

### 🛡️ Admin Dashboard
- **System overview** — total users, elections, pending requests, vote counts
- **Creator approval panel** — approve/reject election creator requests with reason
- **Full audit log** — tracks every significant action (votes, approvals, registrations)
- **User management** capabilities

### 🔔 Toast Notifications
- Custom toast notification system for success, error, warning, and info messages
- Auto-dismiss with smooth animations

---

## 🏗️ Tech Stack

| Layer | Technology |
|:---|:---|
| **Frontend** | React 19, TypeScript 6 |
| **Build Tool** | Vite 8 |
| **Styling** | Tailwind CSS 3.4 |
| **State Management** | Zustand |
| **Routing** | React Router v7 |
| **Backend** | Supabase (Auth, Database, RLS, RPC) |
| **Charts** | Recharts |
| **PDF Generation** | jsPDF + html2canvas |
| **Icons** | Lucide React |
| **Validation** | Zod |
| **Animations** | canvas-confetti |
| **Security** | DOMPurify (XSS prevention) |

---

## 🗂️ Project Structure

```
📦 Online-Election-Management-System
├── 📂 assets/                      # README screenshots
├── 📂 public/                      # Static assets (favicon, icons)
├── 📂 src/
│   ├── 📂 assets/                  # App images & SVGs
│   ├── 📂 components/
│   │   ├── 📂 layout/
│   │   │   ├── DashboardLayout.tsx  # Sidebar + header layout wrapper
│   │   │   └── ProtectedRoute.tsx   # Role-based route guard
│   │   └── 📂 shared/
│   │       ├── ConfirmModal.tsx      # Reusable confirmation dialog
│   │       ├── EmptyState.tsx        # Empty data placeholder
│   │       ├── HCaptcha.tsx          # Bot verification component
│   │       ├── LoadingSkeleton.tsx   # Loading placeholder animations
│   │       └── ToastContainer.tsx   # Notification toast system
│   ├── 📂 lib/
│   │   ├── supabase.ts             # Supabase client + Demo Mode engine
│   │   └── utils.ts                # Utility functions (dates, audit, etc.)
│   ├── 📂 pages/
│   │   ├── 📂 admin/
│   │   │   ├── AdminDashboard.tsx   # System stats + overview
│   │   │   ├── AdminRequests.tsx    # Creator approval management
│   │   │   └── AuditLogs.tsx        # Full system audit trail
│   │   ├── 📂 auth/
│   │   │   ├── LoginPage.tsx        # User login
│   │   │   ├── SignupPage.tsx       # User registration
│   │   │   ├── ForgotPassword.tsx   # Password reset request
│   │   │   ├── ResetPassword.tsx    # Set new password
│   │   │   └── VerifyEmail.tsx      # Email verification
│   │   ├── 📂 creator/
│   │   │   ├── CreatorDashboard.tsx # Creator's election overview
│   │   │   ├── CreateElection.tsx   # New election form
│   │   │   ├── ManageCandidates.tsx # Add/edit candidates
│   │   │   └── ManageVoters.tsx     # Voter registration management
│   │   ├── 📂 public/
│   │   │   ├── LandingPage.tsx      # Public homepage + election browser
│   │   │   └── ElectionDetails.tsx  # Election detail + results + voting
│   │   └── 📂 voter/
│   │       ├── VoterDashboard.tsx   # Voter's election overview
│   │       └── VotePage.tsx         # Secure voting booth (3-step flow)
│   ├── 📂 stores/
│   │   ├── authStore.ts            # Authentication state (Zustand)
│   │   ├── notificationStore.ts    # In-app notifications
│   │   └── toastStore.ts           # Toast notification state
│   ├── App.tsx                     # Root component + routing
│   ├── App.css                     # Global styles
│   ├── index.css                   # Tailwind directives + custom CSS
│   └── main.tsx                    # React entry point
├── 📂 supabase/
│   └── 📂 migrations/
│       └── 20260520000000_init_schema.sql  # Full database schema + RLS policies
├── .env.example                    # Environment variable template
├── .gitignore
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
└── vercel.json                     # Vercel deployment config
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18.x — [Download](https://nodejs.org)
- **npm** ≥ 9.x (comes with Node.js)
- **Git** — [Download](https://git-scm.com)

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/muhammadshahzaib585/Online-Election-Management-System.git
cd Online-Election-Management-System
```

### 2️⃣ Install Dependencies

```bash
npm install
```

### 3️⃣ Run in Demo Mode (No Database Required!)

The app **automatically** runs in Demo Mode when no `.env` file is present. Demo Mode uses `localStorage` with pre-seeded data including:

- 3 elections (Active, Upcoming, Completed)
- 6 candidates with photos and manifestos
- 4 user accounts (Admin, Creator, 2 Voters)
- Pre-seeded votes, registrations, and audit logs

```bash
npm run dev
```

Open your browser at **http://localhost:5173** 🎉

### 4️⃣ (Optional) Connect to Supabase

To use a real Supabase backend:

```bash
# Copy the example environment file
cp .env.example .env
```

Edit `.env` with your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

Then run the SQL migration in your Supabase Dashboard → SQL Editor:

```bash
# File: supabase/migrations/20260520000000_init_schema.sql
```

This creates all tables, RLS policies, triggers, and RPC functions.

---

## 🔑 Demo Mode Login Credentials

| Role | Email | Password |
|:---|:---|:---|
| 🛡️ **Super Admin** | `admin@election.gov` | `adminpassword` |
| 📋 **Election Creator** | `creator@election.gov` | `creatorpassword` |
| 🗳️ **Voter 1** | `voter1@election.gov` | `voterpassword` |
| 🗳️ **Voter 2** | `voter2@election.gov` | `voterpassword` |

### Demo Voting Keys (for Active Election)

| Voter | Secret Key | Status |
|:---|:---|:---|
| Voter 1 | `POLL-A-0001` | ✅ Available |
| Voter 2 | `POLL-A-0002` | ❌ Already Used |

---

## 🏛️ Database Architecture

The system uses **9 core tables** with Row Level Security (RLS) policies:

```mermaid
erDiagram
    PROFILES ||--o{ ELECTION_REQUESTS : submits
    PROFILES ||--o{ ELECTIONS : creates
    PROFILES ||--o{ VOTER_REGISTRATIONS : registers
    PROFILES ||--o{ SECRET_IDS : receives
    PROFILES ||--o{ NOTIFICATIONS : gets
    ELECTIONS ||--o{ CANDIDATES : has
    ELECTIONS ||--o{ VOTER_REGISTRATIONS : accepts
    ELECTIONS ||--o{ SECRET_IDS : generates
    ELECTIONS ||--o{ VOTES : records
    CANDIDATES ||--o{ VOTES : receives
    SECRET_IDS ||--|| VOTES : authorizes
    PROFILES ||--o{ AUDIT_LOGS : triggers
```

### Security Features
- **Row Level Security (RLS)** on all 9 tables
- **Vote anonymity** — `votes` table has NO `voter_id` column
- **Role elevation prevention** — DB trigger blocks non-admin role changes
- **Auto-profile creation** — Supabase trigger creates profile on signup
- **Secret ID uniqueness** — enforced at database level

---

## 📜 Available Scripts

| Command | Description |
|:---|:---|
| `npm run dev` | Start development server (port 5173) |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint for code quality |

---

## 🌐 Deployment

### Vercel (Recommended)

The project includes a `vercel.json` for SPA routing. Deploy with:

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

Or connect your GitHub repo directly at [vercel.com](https://vercel.com).

### Environment Variables for Production

Set these in your deployment platform:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

---

## 🤝 Contributing

Contributions are welcome! Here's how:

1. **Fork** the repository
2. **Create** your feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Muhammad Shahzaib**

- GitHub: [@muhammadshahzaib585](https://github.com/muhammadshahzaib585)

---

<div align="center">

### ⭐ If you found this project helpful, please give it a star!

Made with ❤️ using React, TypeScript & Supabase

</div>
