-- Note: Core demo users, plans, trainers, workouts, members, memberships,
-- attendance, and payments are also safely idempotently seeded on backend startup
-- via DataSeeder.java so passwords use real BCrypt hashes.
-- You may execute schema.sql first, and Spring Boot will verify/seed data on boot.

USE FOTZONE_DB;

INSERT IGNORE INTO membership_plans (name, duration_months, price, description, is_popular, active) VALUES
('1 Month', 1, 2499.00, 'Flexible monthly access with full floor, locker, and initial InBody assessment.', 0, 1),
('3 Months', 3, 6499.00, 'Build momentum with 90 days of structured programming and group classes.', 0, 1),
('6 Months', 6, 11499.00, 'Most popular transformation plan with bi-weekly scans and nutrition roadmap.', 1, 1),
('12 Months', 12, 19999.00, 'Best annual value with VIP recovery lounge and priority personal coaching.', 0, 1),
('Custom Membership', 0, 3999.00, 'Tailored corporate, off-peak, or competition prep membership.', 0, 1);
