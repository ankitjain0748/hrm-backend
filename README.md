# Employee Management System (Mini HRMS)

A full-stack **Mini Human Resource Management System (HRMS)** built to manage employee records, daily attendance tracking, leave workflows, and AI-assisted HR policy support with Role-Based Access Control (**Admin** & **Employee**).

---

## Live Links & Demo

- **Frontend (Vercel):** `https://your-frontend-url.vercel.app`
- **Backend API (Render):** `https://hrm-backend-weld.vercel.app/`
- **Walkthrough Video:** `https://www.loom.com/share/0a1fcf8848d14ae9be8102423b928e31`

### Demo Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@hrms.com` | `Admin@123` |
| **Employee** | `rahul@hrms.com` | `Emp@123` |

---

## Tech Stack

- **Frontend:** Next.js (App Router, JSX), Tailwind CSS
- **Backend:** Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`
- **Database & ORM:** PostgreSQL (Prisma Postgres / Neon), Prisma ORM (`v6`)
- **AI Integration:** Google Gemini API (HR Policy Chatbot with smart rule-based fallback)

---

## Key Features & Modules

### 1. Login & Authentication (RBAC)
- Secure JWT-based authentication with `bcryptjs` password hashing.
- Separate **Admin** and **Employee** roles with protected backend middleware (`authenticate`, `authorizeAdmin`) and role-based frontend navigation.

### 2. Dashboard
- **Admin View:** Total employees count, today's present & absent count, and pending leave requests count.
- **Employee View:** Today's attendance status, total present days, and personal pending leave requests.

### 3. Employee Management (Admin Only)
- Add new employees (atomically creates both `User` login credentials and `Employee` HR profile using Prisma `$transaction`).
- View all employee records with department, designation, and salary details.
- Edit/update employee profiles.
- Delete employee records (`ON DELETE CASCADE` cleanly removes linked auth, attendance, and leave records).

### 4. Attendance Management
- Employees can mark their daily attendance (`PRESENT`, `HALF_DAY`, `ABSENT`) with duplicate prevention (`@@unique([employeeId, date])`).
- Employees can view their personal attendance history.
- Admins can track daily present and absent employees across the organization by date.

### 5. Leave Management
- Employees can apply for leave (`CASUAL`, `SICK`, `PAID`) with start date, end date, and reason.
- Employees can track their leave request status (`PENDING`, `APPROVED`, `REJECTED`).
- Admins can review all requests and approve or reject leaves.

### 6. AI Integration – AI HR Assistant Chatbot
- Floating **AI HR Help** chatbot available inside the dashboard.
- Answers employee questions regarding leave policies, office timings, and attendance rules using the Gemini API (with an automatic fallback handler if no API key is configured).

---

## Database Structure (PostgreSQL + Prisma)

The database is normalized into **4 relational tables**:

1. **`User`**: Stores authentication data (`id`, `email`, `passwordHash`, `role`, `createdAt`).
2. **`Employee`**: Stores HR profile details (`id`, `userId` FK, `empCode`, `fullName`, `phone`, `department`, `designation`, `joiningDate`, `salary`).
3. **`Attendance`**: Tracks daily attendance (`id`, `employeeId` FK, `date`, `status`, `checkInTime`, `notes`) with a composite unique constraint on `(employeeId, date)`.
4. **`LeaveRequest`**: Tracks leave applications (`id`, `employeeId` FK, `leaveType`, `startDate`, `endDate`, `reason`, `status`, `reviewedById` FK).

### Entity Relationships
- `User` **1 : 1** `Employee` (`onDelete: Cascade`)
- `Employee` **1 : Many** `Attendance` (`onDelete: Cascade`)
- `Employee` **1 : Many** `LeaveRequest` (`onDelete: Cascade`)
- `User (Admin)` **1 : Many** `LeaveRequest` as `reviewedBy` (`onDelete: SetNull`)

---

## API Endpoints Overview

| Module | Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Health** | `GET` | `/api/health` | Public | Verify server & PostgreSQL connection |
| **Auth** | `POST` | `/api/auth/login` | Public | Login and receive JWT token |
| **Auth** | `GET` | `/api/auth/me` | Logged-in | Get current authenticated user |
| **Dashboard** | `GET` | `/api/dashboard/stats` | Admin / Emp | Role-specific dashboard metrics |
| **Employees** | `GET` | `/api/employees` | Admin | Fetch all employees |
| **Employees** | `POST` | `/api/employees` | Admin | Create user + employee atomically |
| **Employees** | `PUT` | `/api/employees/:id` | Admin | Update employee details |
| **Employees** | `DELETE` | `/api/employees/:id` | Admin | Delete employee & user |
| **Attendance** | `POST` | `/api/attendance/mark` | Emp / Admin | Mark/upsert daily attendance |
| **Attendance** | `GET` | `/api/attendance` | Admin / Emp | View daily team tracker or personal history |
| **Leaves** | `POST` | `/api/leaves` | Employee | Submit new leave request |
| **Leaves** | `GET` | `/api/leaves` | Admin / Emp | View all leaves (Admin) or own leaves (Emp) |
| **Leaves** | `PATCH` | `/api/leaves/:id/status` | Admin | Approve or reject leave request |
| **AI** | `POST` | `/api/ai/hr-chat` | Logged-in | Ask HR policy questions to AI assistant |
| **Seed** | `POST` | `/api/seed/bulk` | Dev/Setup | Populate all 4 tables with sample data |

---

## Local Project Setup

### Prerequisites
- Node.js (v18+)
- PostgreSQL database (Local or Cloud like Prisma Postgres / Neon)

### 1. Backend Setup (`backend/`)
```bash
cd backend
npm install