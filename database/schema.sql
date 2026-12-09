-- ============================================================================
-- FITZONE Gym Management System - MySQL 8.0 Database Schema
-- ============================================================================
CREATE DATABASE IF NOT EXISTS fitzone_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE fitzone_db;

-- 1. USERS (Authentication & Role-Based Access Control)
CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN', 'MEMBER') NOT NULL DEFAULT 'MEMBER',
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_users_email UNIQUE (email)
) ENGINE=InnoDB;

-- 2. TRAINERS
CREATE TABLE IF NOT EXISTS trainers (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(150) NOT NULL,
  specialization VARCHAR(160) NOT NULL,
  experience_years INT NOT NULL DEFAULT 1,
  schedule_summary VARCHAR(200) NOT NULL DEFAULT 'Mon-Sat 6:00 AM - 2:00 PM',
  availability_status ENUM('AVAILABLE', 'BUSY', 'OFF_DUTY') NOT NULL DEFAULT 'AVAILABLE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_trainers_email UNIQUE (email),
  CONSTRAINT chk_trainer_exp CHECK (experience_years >= 0)
) ENGINE=InnoDB;

-- 3. WORKOUT PLANS
CREATE TABLE IF NOT EXISTS workout_plans (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  goal VARCHAR(150) NOT NULL,
  difficulty ENUM('BEGINNER', 'INTERMEDIATE', 'ADVANCED') NOT NULL DEFAULT 'INTERMEDIATE',
  weekly_schedule TEXT NOT NULL,
  trainer_id BIGINT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_workout_plan_trainer FOREIGN KEY (trainer_id) REFERENCES trainers(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 4. EXERCISES
CREATE TABLE IF NOT EXISTS exercises (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(80) NOT NULL,
  sets_reps VARCHAR(60) NOT NULL DEFAULT '3 x 10-12',
  equipment VARCHAR(100) NOT NULL DEFAULT 'Bodyweight',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_exercises_category (category)
) ENGINE=InnoDB;

-- 5. MEMBERSHIP PLANS
CREATE TABLE IF NOT EXISTS membership_plans (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  duration_months INT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  description VARCHAR(400) NULL,
  is_popular TINYINT(1) NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_membership_plan_name UNIQUE (name),
  CONSTRAINT chk_plan_duration CHECK (duration_months >= 0),
  CONSTRAINT chk_plan_price CHECK (price >= 0)
) ENGINE=InnoDB;

-- 6. MEMBERS
CREATE TABLE IF NOT EXISTS members (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(150) NOT NULL,
  address VARCHAR(255) NULL,
  joining_date DATE NOT NULL,
  emergency_contact VARCHAR(120) NULL,
  photo_url VARCHAR(500) NULL,
  assigned_workout_plan_id BIGINT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_members_user UNIQUE (user_id),
  CONSTRAINT uk_members_email UNIQUE (email),
  CONSTRAINT uk_members_phone UNIQUE (phone),
  CONSTRAINT fk_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_members_workout_plan FOREIGN KEY (assigned_workout_plan_id) REFERENCES workout_plans(id) ON DELETE SET NULL,
  INDEX idx_members_name (full_name),
  INDEX idx_members_phone (phone)
) ENGINE=InnoDB;

-- 7. MEMBERSHIPS (Active, Expiring Soon, Expired History)
CREATE TABLE IF NOT EXISTS memberships (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  member_id BIGINT NOT NULL,
  plan_id BIGINT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('ACTIVE', 'EXPIRING_SOON', 'EXPIRED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
  payment_status ENUM('PAID', 'PENDING') NOT NULL DEFAULT 'PAID',
  auto_renew TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_memberships_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  CONSTRAINT fk_memberships_plan FOREIGN KEY (plan_id) REFERENCES membership_plans(id) ON DELETE RESTRICT,
  CONSTRAINT chk_membership_dates CHECK (end_date >= start_date),
  INDEX idx_memberships_status_end (status, end_date)
) ENGINE=InnoDB;

-- 8. ATTENDANCE (Check-In / Check-Out)
CREATE TABLE IF NOT EXISTS attendance (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  member_id BIGINT NOT NULL,
  attendance_date DATE NOT NULL,
  check_in_time DATETIME NOT NULL,
  check_out_time DATETIME NULL,
  duration_minutes INT NULL,
  status ENUM('CHECKED_IN', 'CHECKED_OUT') NOT NULL DEFAULT 'CHECKED_IN',
  notes VARCHAR(255) NULL,
  CONSTRAINT fk_attendance_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  INDEX idx_attendance_date (attendance_date),
  INDEX idx_attendance_member_status (member_id, status)
) ENGINE=InnoDB;

-- 9. PAYMENTS (Cash, UPI, HMAC-Verified Online Gateway)
CREATE TABLE IF NOT EXISTS payments (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  receipt_number VARCHAR(60) NOT NULL,
  member_id BIGINT NOT NULL,
  membership_id BIGINT NULL,
  plan_id BIGINT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_method ENUM('CASH', 'UPI', 'ONLINE') NOT NULL,
  payment_status ENUM('PAID', 'PENDING', 'PENDING_VERIFICATION', 'FAILED') NOT NULL DEFAULT 'PENDING',
  transaction_ref VARCHAR(120) NULL,
  gateway_order_id VARCHAR(120) NULL,
  gateway_payment_id VARCHAR(120) NULL,
  gateway_signature VARCHAR(255) NULL,
  gateway_verified TINYINT(1) NOT NULL DEFAULT 0,
  paid_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_payments_receipt UNIQUE (receipt_number),
  CONSTRAINT fk_payments_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  CONSTRAINT fk_payments_membership FOREIGN KEY (membership_id) REFERENCES memberships(id) ON DELETE SET NULL,
  CONSTRAINT fk_payments_plan FOREIGN KEY (plan_id) REFERENCES membership_plans(id) ON DELETE SET NULL,
  CONSTRAINT chk_payment_amount CHECK (amount >= 0),
  INDEX idx_payments_status_paid (payment_status, paid_at)
) ENGINE=InnoDB;

-- 10. NOTIFICATIONS (Automatic Expiry Reminders + Owner Alerts + Delivery History)
CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  member_id BIGINT NULL,
  recipient_role ENUM('ADMIN', 'MEMBER') NOT NULL,
  recipient_name VARCHAR(120) NOT NULL,
  recipient_contact VARCHAR(150) NULL,
  trigger_type VARCHAR(60) NOT NULL,
  channel ENUM('IN_APP', 'EMAIL', 'WHATSAPP') NOT NULL DEFAULT 'IN_APP',
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  delivery_status ENUM('SENT', 'QUEUED', 'FAILED') NOT NULL DEFAULT 'SENT',
  provider_response VARCHAR(255) NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  dedupe_key VARCHAR(160) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  INDEX idx_notifications_member (member_id, is_read),
  INDEX idx_notifications_dedupe (dedupe_key)
) ENGINE=InnoDB;

-- 11. TRAINER ASSIGNMENTS
CREATE TABLE IF NOT EXISTS trainer_assignments (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  member_id BIGINT NOT NULL,
  trainer_id BIGINT NOT NULL,
  schedule_slot VARCHAR(150) NOT NULL,
  notes VARCHAR(255) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ta_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  CONSTRAINT fk_ta_trainer FOREIGN KEY (trainer_id) REFERENCES trainers(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 12. FITNESS PROGRESS TRACKING
CREATE TABLE IF NOT EXISTS fitness_progress (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  member_id BIGINT NOT NULL,
  recorded_date DATE NOT NULL,
  weight_kg DECIMAL(5, 2) NOT NULL,
  body_fat_pct DECIMAL(4, 2) NULL,
  squat_pr_kg DECIMAL(5, 2) NULL,
  bench_pr_kg DECIMAL(5, 2) NULL,
  notes VARCHAR(255) NULL,
  CONSTRAINT fk_progress_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  INDEX idx_progress_member_date (member_id, recorded_date)
) ENGINE=InnoDB;

-- 13. PUBLIC CONTACT INQUIRIES
CREATE TABLE IF NOT EXISTS contact_inquiries (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  message TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 14. GYM & OWNER SETTINGS
CREATE TABLE IF NOT EXISTS gym_settings (
  id BIGINT PRIMARY KEY,
  club_name VARCHAR(120) NOT NULL,
  club_email VARCHAR(150) NOT NULL,
  club_phone VARCHAR(30) NOT NULL,
  club_address VARCHAR(255) NOT NULL,
  club_hours VARCHAR(200) NOT NULL,
  whatsapp_phone_number_id VARCHAR(100) NULL,
  whatsapp_access_token VARCHAR(500) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
