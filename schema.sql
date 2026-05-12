-- Actors Room Database Schema
CREATE DATABASE IF NOT EXISTS actors_room;
USE actors_room;

-- Admins table
CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Students table
CREATE TABLE IF NOT EXISTS students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    phone VARCHAR(20),
    course VARCHAR(100),
    status ENUM('Active', 'Inactive') DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    status ENUM('Paid', 'Pending') DEFAULT 'Pending',
    payment_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- Schedules table
CREATE TABLE IF NOT EXISTS schedules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course VARCHAR(100) NOT NULL,
    batch VARCHAR(100),
    trainer VARCHAR(100),
    session_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed admin user (password: admin123)
INSERT IGNORE INTO admins (name, email, password_hash)
VALUES ('Admin', 'admin@actorsroom.io', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMeSSgamqpgyiD3KiORz3h2oGq');

-- Seed students
INSERT IGNORE INTO students (name, email, phone, course, status) VALUES
('Aarav Mehta', 'aarav@mail.com', '+91 98100 11221', 'Acting Pro', 'Active'),
('Priya Sharma', 'priya@mail.com', '+91 98100 99887', 'Theatre Foundation', 'Active'),
('Rohit Khanna', 'rohit@mail.com', '+91 98100 33445', 'Camera Acting', 'Inactive'),
('Sara Iyer', 'sara@mail.com', '+91 98100 22113', 'Voice & Diction', 'Active'),
('Kabir Singh', 'kabir@mail.com', '+91 98100 77665', 'Acting Pro', 'Active');

-- Seed payments
INSERT IGNORE INTO payments (student_id, amount, status, payment_date) VALUES
(1, 12000, 'Paid', '2026-04-12'),
(2, 9500, 'Pending', '2026-04-20'),
(3, 15000, 'Paid', '2026-04-05'),
(4, 7500, 'Pending', '2026-04-25'),
(5, 12000, 'Paid', '2026-04-18');

-- Seed schedules
INSERT IGNORE INTO schedules (course, batch, trainer, session_date, start_time, end_time) VALUES
('Acting Pro', 'Batch A', 'Neha Kapoor', '2026-05-02', '10:00:00', '12:00:00'),
('Theatre Foundation', NULL, 'Vikram Joshi', '2026-05-02', '14:00:00', '16:00:00'),
('Camera Acting', NULL, 'Riya Das', '2026-05-03', '11:00:00', '13:00:00'),
('Voice & Diction', NULL, 'Arjun Rao', '2026-05-04', '09:00:00', '11:00:00'),
('Acting Pro', 'Batch B', 'Neha Kapoor', '2026-05-04', '16:00:00', '18:00:00');
