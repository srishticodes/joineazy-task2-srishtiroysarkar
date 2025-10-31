# Joineazy - Group & Assignment Management System

A lightweight, role-based web application for managing student groups and assignment submissions.

---

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose installed
- Ports available: 3000 (frontend), 4000 (backend), 5432 (postgres), 8080 (adminer)

### Run the Application

```bash
# Clone and navigate to project
cd joineazy-task2-srishtiroysarkar

# Start all services
docker-compose up --build
```

**Access Points:**
- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:4000
- **Adminer (DB Admin):** http://localhost:8080

### Apply Database Migrations

```bash
# Copy and run migrations
docker cp backend/migrations/001_init.sql joineazy-postgres:/tmp/
docker cp backend/migrations/002_notifications.sql joineazy-postgres:/tmp/

docker exec joineazy-postgres psql -U postgres -d joineazy -f /tmp/001_init.sql
docker exec joineazy-postgres psql -U postgres -d joineazy -f /tmp/002_notifications.sql

# Create sample users
docker exec joineazy-postgres psql -U postgres -d joineazy -f /tmp/create-admin.sql
```

### Test Accounts

**Admin:** `admin@joineazy.com` / `Admin123`
**Students:**
- `student1@joineazy.com` / `Student123` (Alice Johnson)
- `student2@joineazy.com` / `Student123` (Bob Smith)
- `student3@joineazy.com` / `Student123` (Carol Williams)

---

## 📚 Tech Stack

### Frontend
- **React 18** + **Vite** (Fast HMR)
- **Tailwind CSS** (Responsive styling)
- **React Router v6** (Client-side routing)

### Backend
- **Node.js 18** + **Express.js**
- **PostgreSQL 15** (Relational database)
- **JWT** (Token-based auth, 12hr expiry)
- **Bcrypt** (Password hashing)

### DevOps
- **Docker & Docker Compose** (Containerization)
- **Nodemon** (Hot reload in development)

---

## ✨ Features

### 👨‍🎓 Student Features
- ✅ Register & login with JWT authentication
- ✅ Create groups and invite members by email
- ✅ View assigned assignments with OneDrive links
- ✅ **Two-step submission confirmation** (prevents accidental confirmations)
- ✅ **Visual progress tracking** with color-coded badges and progress bars
- ✅ Real-time notification system for assignment updates

### 👨‍🏫 Admin (Professor) Features
- ✅ Create, edit, and delete assignments
- ✅ Assign to all groups or select specific groups
- ✅ **Analytics dashboard** with:
  - Group-wise submission tracking
  - Student-wise submission tracking
  - Assignment-wise completion percentages
  - Recent confirmations feed
- ✅ Automatic notifications to students on assignment updates

---

## 📁 Project Structure

```
joineazy-task2-srishtiroysarkar/
├── backend/
│   ├── src/
│   │   ├── config/           # Environment configuration
│   │   ├── controllers/      # Business logic
│   │   │   ├── authController.js
│   │   │   ├── assignmentController.js
│   │   │   ├── groupController.js
│   │   │   ├── analyticsController.js
│   │   │   └── notificationsController.js
│   │   ├── db/               # Database connection pool
│   │   ├── middleware/       # Auth & role-based access
│   │   ├── routes/           # API route definitions
│   │   └── index.js          # Express server
│   ├── migrations/           # SQL schema migrations
│   ├── scripts/              # Seed data scripts
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/            # Route-level pages
│   │   ├── utils/            # API utilities
│   │   ├── App.jsx           # Root component with routes
│   │   └── main.jsx          # Entry point
│   ├── Dockerfile
│   └── package.json
├── dbdata/                   # PostgreSQL data volume
├── docker-compose.yml
└── README.md
```

---

## 🔌 API Endpoints

### Authentication
```
POST   /api/auth/register     # Create new user
POST   /api/auth/login        # Login and get JWT
GET    /api/auth/me           # Get current user profile
```

### Assignments (Protected)
```
GET    /api/assignments       # List assignments (filtered by role)
POST   /api/assignments       # Create assignment (admin only)
PUT    /api/assignments/:id   # Update assignment (admin only)
DELETE /api/assignments/:id   # Delete assignment (admin only)
```

### Groups (Protected)
```
GET    /api/groups            # List user's groups
POST   /api/groups            # Create group (students)
GET    /api/groups/:id        # Get group details with assignments
POST   /api/groups/:id/invite # Invite member to group
POST   /api/groups/:groupId/assignments/:assignmentId/confirm
                              # Confirm submission (students)
```

### Analytics (Admin Only)
```
GET    /api/analytics         # Dashboard data (group, student, assignment stats)
```

### Notifications (Protected)
```
GET    /api/notifications     # Get user notifications
PUT    /api/notifications/:id/read  # Mark notification as read
```

---

## 🗄️ Database Schema

### Core Tables

**users**
- Stores user accounts (students & admins)
- Fields: `id`, `name`, `email`, `password_hash`, `role`, `created_at`

**groups**
- Represents student groups
- Fields: `id`, `name`, `created_by_user_id`, `created_at`

**group_members**
- Tracks group membership
- Fields: `id`, `group_id`, `student_id`, `role_in_group`, `joined_at`

**assignments**
- Assignment details created by admins
- Fields: `id`, `title`, `description`, `due_date`, `onedrive_link`, `assigned_to_all`, `created_by_admin_id`

**group_assignments**
- Links assignments to groups and tracks confirmations
- Fields: `id`, `group_id`, `assignment_id`, `submission_confirmed`, `confirmed_by_student_id`, `confirmed_at`

**notifications**
- Stores user notifications
- Fields: `id`, `user_id`, `title`, `message`, `type`, `is_read`, `created_at`, `related_assignment_id`

### Relationships
```mermaid
erDiagram
    users ||--o{ groups : creates
    users ||--o{ group_members : belongs_to
    groups ||--o{ group_members : has
    users ||--o{ assignments : creates
    assignments ||--o{ group_assignments : assigned_to
    groups ||--o{ group_assignments : has
    users ||--o{ group_assignments : confirms
    users ||--o{ notifications : receives
    assignments ||--o{ notifications : related_to
```

---

## 🏗️ Architecture

### Request Flow

```
Client (React)
    ↓ HTTP Request + JWT Token
Backend (Express)
    ↓ Authenticate Middleware
Controller (Business Logic)
    ↓ SQL Query
Database (PostgreSQL)
    ↓ Result
Controller → Response
    ↓ JSON
Client (Update UI)
```

### Key Design Patterns

**1. MVC Pattern**
- Models: Database schema
- Views: React components
- Controllers: Business logic handlers

**2. Role-Based Access Control (RBAC)**
- `authenticate` middleware: Verifies JWT token
- `requireAdmin` middleware: Restricts admin routes
- `requireStudent` middleware: Restricts student routes

**3. Repository Pattern**
- Centralized database queries in controllers
- Consistent error handling
- Transaction support for complex operations

**4. Component-Based UI**
- Reusable modals (Create, Edit, Confirm, Invite)
- Shared utilities (`api.js` for API calls)
- Consistent styling with Tailwind

---

## 🎯 Key Design Decisions

### 1. Two-Step Confirmation
**Why?** Prevents accidental confirmations
- Step 1: "I Have Submitted" (shows warning)
- Step 2: "Confirm" (final confirmation with notification)

### 2. Progress Tracking
**Visual Feedback:**
- 🟢 80-100%: Complete (Green)
- 🔵 75-79%: On Track (Blue)
- 🟡 50-74%: In Progress (Yellow)
- 🔴 0-49%: Needs Attention (Red)

### 3. Notification System
**Automatic Alerts:**
- When admin edits an assignment, all assigned students are notified
- Prevents students from missing updated details or deadlines

### 4. Flexible Assignment Distribution
**Two Modes:**
- **Assign to All:** Automatically creates `group_assignments` for all existing groups
- **Select Groups:** Manually choose specific groups

### 5. Student-Wise Analytics
**Granular Tracking:**
- Groups a student belongs to
- Total assignments assigned
- Confirmed assignments (by group)
- Personally confirmed (by this student)
- Completion percentage

---

## 🔐 Security Features

- ✅ Password hashing with **Bcrypt** (10 salt rounds)
- ✅ JWT authentication with **12-hour expiry**
- ✅ Parameterized SQL queries (prevents SQL injection)
- ✅ Role-based middleware protection
- ✅ Input validation with **express-validator**
- ✅ CORS enabled for cross-origin requests
- ✅ Token stored in `localStorage` (cleared on logout)

---

## 🛠️ Development

### Local Development (without Docker)

**Backend:**
```bash
cd backend
npm install
# Create .env file with DATABASE_URL, JWT_SECRET, PORT
npm run dev  # Runs on port 4000 with nodemon
```

**Frontend:**
```bash
cd frontend
npm install
# Create .env with VITE_API_URL=http://localhost:4000
npm run dev  # Runs on port 3000 with HMR
```

### Environment Variables

**Backend (.env):**
```env
PORT=4000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/joineazy
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=12h
```

**Frontend (.env):**
```env
VITE_API_URL=http://localhost:4000
```

---

## 📊 Usage Examples

### Creating an Assignment (Admin)
1. Login as admin
2. Go to Assignments page
3. Click "Create Assignment"
4. Fill in: Title, Description, Due Date, OneDrive Link
5. Choose: "Assign to all groups" or select specific groups
6. Click "Create Assignment"

### Confirming Submission (Student)
1. Login as student
2. Go to "My Groups"
3. Select your group
4. Find the assignment
5. Click "Confirm Submission"
6. Step 1: Read warning → Click "I Have Submitted"
7. Step 2: Review → Click "Confirm"

### Viewing Analytics (Admin)
1. Login as admin
2. Click "Analytics" in navigation
3. View:
   - Summary cards (students, groups, assignments, confirmations)
   - Group-wise submission table
   - Assignment-wise progress
   - Student-wise submission table
   - Recent confirmations feed

---

## 🐛 Troubleshooting

**Issue:** Backend can't connect to database
```bash
# Restart PostgreSQL container
docker restart joineazy-postgres

# Check logs
docker logs joineazy-postgres
```

**Issue:** Frontend shows "Request failed"
```bash
# Check backend is running
docker logs joineazy-backend

# Restart backend
docker restart joineazy-backend
```

**Issue:** "No groups assigned" showing incorrectly
```bash
# Restart backend to reload assignment query
docker restart joineazy-backend
```

**Issue:** Port already in use
```bash
# Stop all containers
docker-compose down

# Start fresh
docker-compose up --build
```

---

## 📝 License

This project is for educational purposes (Joineazy Task 2).
