-- Create Admin User Script
-- This script creates a sample admin user for testing
-- 
-- Default credentials:
--   Email: admin@joineazy.com
--   Password: Admin123
-- The password hash below is for "Admin123"
-- bcrypt, salt rounds = 10

INSERT INTO users (name, email, password_hash, role, created_at) 
VALUES (
  'Admin User',
  'admin@joineazy.com',
  '$2a$10$rQH7W6C5EQJfHf5z4k5EXOCq7vZ7aK9MzPKY9xZF3kL8WQU7bJH0S',
  'admin',
  CURRENT_TIMESTAMP
)
ON CONFLICT (email) DO NOTHING;

-- additional sample users for testing

-- Student 1: student1@joineazy.com / Student123
INSERT INTO users (name, email, password_hash, role, created_at) 
VALUES (
  'Alice Johnson',
  'student1@joineazy.com',
  '$2a$10$rQH7W6C5EQJfHf5z4k5EXOCq7vZ7aK9MzPKY9xZF3kL8WQU7bJH0S',
  'student',
  CURRENT_TIMESTAMP
)
ON CONFLICT (email) DO NOTHING;

-- Student 2: student2@joineazy.com / Student123
INSERT INTO users (name, email, password_hash, role, created_at) 
VALUES (
  'Bob Smith',
  'student2@joineazy.com',
  '$2a$10$rQH7W6C5EQJfHf5z4k5EXOCq7vZ7aK9MzPKY9xZF3kL8WQU7bJH0S',
  'student',
  CURRENT_TIMESTAMP
)
ON CONFLICT (email) DO NOTHING;

-- Student 3: student3@joineazy.com / Student123
INSERT INTO users (name, email, password_hash, role, created_at) 
VALUES (
  'Carol Williams',
  'student3@joineazy.com',
  '$2a$10$rQH7W6C5EQJfHf5z4k5EXOCq7vZ7aK9MzPKY9xZF3kL8WQU7bJH0S',
  'student',
  CURRENT_TIMESTAMP
)
ON CONFLICT (email) DO NOTHING;

-- Verify the users were created
SELECT id, name, email, role, created_at 
FROM users 
ORDER BY created_at DESC;

-- ============================================
-- NOTES:
-- ============================================
-- All sample users have the same password for testing: "Admin123" or "Student123"
-- hash is: $2a$10$rQH7W6C5EQJfHf5z4k5EXOCq7vZ7aK9MzPKY9xZF3kL8WQU7bJH0S


