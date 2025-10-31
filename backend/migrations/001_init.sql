-- Joineazy Database Schema Migration
-- Migration: 001_init.sql
-- Created: 2025-10-31
-- Description: Initial schema setup for users, groups, assignments, and related tables

-- Enable UUID extension (optional, if you want to use UUIDs instead of SERIAL)
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop tables if they exist (for clean re-runs)
DROP TABLE IF EXISTS group_assignments CASCADE;
DROP TABLE IF EXISTS assignments CASCADE;
DROP TABLE IF EXISTS group_members CASCADE;
DROP TABLE IF EXISTS groups CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TYPE IF EXISTS user_role;

-- Create ENUM type for user roles
CREATE TYPE user_role AS ENUM ('student', 'admin');

-- ============================================
-- Table: users
-- ============================================
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'student',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Index on email for fast lookups
CREATE INDEX idx_users_email ON users(email);

-- ============================================
-- Table: groups
-- ============================================
CREATE TABLE groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    created_by_user_id INTEGER NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign key constraint
    CONSTRAINT fk_groups_created_by_user
        FOREIGN KEY (created_by_user_id) 
        REFERENCES users(id)
        ON DELETE CASCADE
);

-- Index on creator for queries
CREATE INDEX idx_groups_created_by_user_id ON groups(created_by_user_id);

-- ============================================
-- Table: group_members
-- ============================================
CREATE TABLE group_members (
    id SERIAL PRIMARY KEY,
    group_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    role_in_group TEXT,
    joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign key constraints with CASCADE
    CONSTRAINT fk_group_members_group
        FOREIGN KEY (group_id) 
        REFERENCES groups(id)
        ON DELETE CASCADE,
    
    CONSTRAINT fk_group_members_student
        FOREIGN KEY (student_id) 
        REFERENCES users(id)
        ON DELETE CASCADE,
    
    -- Ensure a student can only be in a group once
    CONSTRAINT uq_group_student UNIQUE (group_id, student_id)
);

-- Index on group_id for efficient member lookups
CREATE INDEX idx_group_members_group_id ON group_members(group_id);

-- Index on student_id to find all groups a student belongs to
CREATE INDEX idx_group_members_student_id ON group_members(student_id);

-- ============================================
-- Table: assignments
-- ============================================
CREATE TABLE assignments (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    due_date TIMESTAMP NOT NULL,
    onedrive_link TEXT,
    assigned_to_all BOOLEAN NOT NULL DEFAULT TRUE,
    created_by_admin_id INTEGER NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign key constraint
    CONSTRAINT fk_assignments_created_by_admin
        FOREIGN KEY (created_by_admin_id) 
        REFERENCES users(id)
        ON DELETE CASCADE
);

-- Index on creator for admin queries
CREATE INDEX idx_assignments_created_by_admin_id ON assignments(created_by_admin_id);

-- Index on due_date for sorting and filtering
CREATE INDEX idx_assignments_due_date ON assignments(due_date);

-- ============================================
-- Table: group_assignments
-- ============================================
CREATE TABLE group_assignments (
    id SERIAL PRIMARY KEY,
    group_id INTEGER NOT NULL,
    assignment_id INTEGER NOT NULL,
    submission_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    confirmed_by_student_id INTEGER,
    confirmed_at TIMESTAMP,
    
    -- Foreign key constraints with CASCADE
    CONSTRAINT fk_group_assignments_group
        FOREIGN KEY (group_id) 
        REFERENCES groups(id)
        ON DELETE CASCADE,
    
    CONSTRAINT fk_group_assignments_assignment
        FOREIGN KEY (assignment_id) 
        REFERENCES assignments(id)
        ON DELETE CASCADE,
    
    CONSTRAINT fk_group_assignments_confirmed_by_student
        FOREIGN KEY (confirmed_by_student_id) 
        REFERENCES users(id)
        ON DELETE SET NULL,
    
    -- Ensure a group can only have one record per assignment
    CONSTRAINT uq_group_assignment UNIQUE (group_id, assignment_id)
);

-- Index on assignment_id for efficient queries
CREATE INDEX idx_group_assignments_assignment_id ON group_assignments(assignment_id);

-- Index on group_id for efficient queries
CREATE INDEX idx_group_assignments_group_id ON group_assignments(group_id);

-- Index on submission status for filtering
CREATE INDEX idx_group_assignments_submission_confirmed ON group_assignments(submission_confirmed);

-- ============================================
-- Sample Data (Optional - for testing)
-- ============================================

-- Insert sample admin user
INSERT INTO users (name, email, password_hash, role) VALUES
('Admin User', 'admin@joineazy.com', '$2a$10$examplehashedpassword', 'admin'),
('John Doe', 'john@example.com', '$2a$10$examplehashedpassword', 'student'),
('Jane Smith', 'jane@example.com', '$2a$10$examplehashedpassword', 'student'),
('Bob Johnson', 'bob@example.com', '$2a$10$examplehashedpassword', 'student');

-- Insert sample groups
INSERT INTO groups (name, created_by_user_id) VALUES
('Team Alpha', 2),
('Team Beta', 3);

-- Insert sample group members
INSERT INTO group_members (group_id, student_id, role_in_group) VALUES
(1, 2, 'Leader'),
(1, 3, 'Member'),
(2, 3, 'Leader'),
(2, 4, 'Member');

-- Insert sample assignments
INSERT INTO assignments (title, description, due_date, onedrive_link, assigned_to_all, created_by_admin_id) VALUES
('Assignment 1', 'Complete the first assignment', '2025-11-15 23:59:59', 'https://onedrive.example.com/assignment1', TRUE, 1),
('Assignment 2', 'Complete the second assignment', '2025-11-20 23:59:59', 'https://onedrive.example.com/assignment2', TRUE, 1),
('Special Project', 'Group-specific project', '2025-11-25 23:59:59', 'https://onedrive.example.com/project', FALSE, 1);

-- Insert sample group assignments
INSERT INTO group_assignments (group_id, assignment_id, submission_confirmed) VALUES
(1, 1, FALSE),
(1, 2, FALSE),
(2, 1, TRUE),
(2, 3, FALSE);

-- Update one confirmation
UPDATE group_assignments 
SET submission_confirmed = TRUE, 
    confirmed_by_student_id = 2, 
    confirmed_at = CURRENT_TIMESTAMP 
WHERE group_id = 1 AND assignment_id = 1;

-- ============================================
-- Verification Queries
-- ============================================

-- Uncomment to verify the schema
-- SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;
-- SELECT * FROM users;
-- SELECT * FROM groups;
-- SELECT * FROM group_members;
-- SELECT * FROM assignments;
-- SELECT * FROM group_assignments;

