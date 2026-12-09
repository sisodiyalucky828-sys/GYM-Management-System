# FITZONE — Commercial Gym Management System

Full-stack Gym Management Platform built with **React + Tailwind CSS + Recharts + Lucide React** (frontend), **Java Spring Boot 4.1.2 + Spring Security (JWT + RBAC)** (backend), and **MySQL 8.0** (database).

---

## Project Structure

```text
d:\pushpagymstartup
├── database/
│   ├── schema.sql          # Complete MySQL 8.0 schema (13 relational tables + FK constraints)
│   └── seed.sql            # Baseline membership plans seed
├── backend/                # Java Spring Boot 4.1.2 REST API
│   ├── pom.xml
│   ├── .env.example
│   └── src/
│       ├── main/java/com/fitzone/
│       │   ├── config/     # DataSeeder, WebConfig (CORS & photo uploads)
│       │   ├── controller/ # Auth, Public, Admin Dashboard/Members/Attendance/Memberships/Payments/Trainers/Workouts/Notifications/Reports, Member Portal
│       │   ├── entity/     # JPA Entities matching MySQL schema
│       │   ├── exception/  # ApiException & GlobalExceptionHandler
│       │   ├── repository/ # Spring Data JPA Repositories
│       │   ├── security/   # HMAC-SHA256 JwtService, JwtAuthenticationFilter, BCrypt + RBAC SecurityConfig
│       │   └── service/    # MembershipService, NotificationService, PaymentGatewayService, ReportExportService
│       └── test/           # MockMvc Integration Tests (FitzoneIntegrationTests)
└── frontend/               # React + Vite + Tailwind CSS v4
    └── src/
        ├── components/common/ # BrandLogo, ThemeToggle, Modal, StatusBadge, ReceiptModal, PaymentGatewayModal
        ├── context/           # AuthContext, ThemeContext (Dark/Light), ToastContext
        ├── layouts/           # AdminLayout, MemberLayout
        ├── pages/
        │   ├── HomePage.jsx   # Commercial Gym Landing Page
        │   ├── AuthPage.jsx   # Secure Login & Registration
        │   ├── admin/         # Owner Dashboard, Members, Attendance, Memberships, Payments, Trainers, Workouts, Notifications, Reports
        │   └── member/        # Isolated Member Portal (Overview, Attendance, Billing, Workouts, Notifications, Profile)
        └── services/api.js    # Centralized JWT REST API client
```

---

## Setup & Running Locally

### 1. Database (MySQL 8.0)
Execute `database/schema.sql` (or allow Spring Boot JDBC `createDatabaseIfNotExist=true` to initialize `fitzone_db` on startup):
```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < database\schema.sql
```

### 2. Backend (Spring Boot on `:8080`)
Runs immediately with persistent local file-backed H2 (`MODE=MySQL`, data saved under `backend/data/`) as the default profile:
```powershell
cd backend
mvn spring-boot:run
```
To switch to your live **MySQL 8.0** database (`MYSQL80`), set `SPRING_PROFILES_ACTIVE=mysql` and your MySQL password:
```powershell
cd backend
$env:SPRING_PROFILES_ACTIVE="mysql"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
mvn spring-boot:run
```
Optional integrations (read via env vars):
- **Email SMTP**: `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`
- **WhatsApp Business Cloud API**: `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_API_TOKEN`
- **Razorpay Test Mode**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (when omitted, FITZONE uses its built-in HMAC-SHA256 signed sandbox gateway so online payments are always cryptographically verified before marking `PAID`)

### 3. Frontend (React + Vite on `:5173`)
```powershell
cd frontend
npm install
npm run dev
```

---

## Seeded Accounts (BCrypt Hashed on Startup)
- **Gym Owner (ADMIN):** `owner@fitzone.fit` / `Admin@123`
- **Member Portal (MEMBER):** `aarav@fitzone.fit` / `Member@123` (also `diya@fitzone.fit`, `rohan@fitzone.fit`, `sneha@fitzone.fit`)
