-- AKOUM Tutoring Center database (XAMPP: MariaDB / MySQL)
-- Import: phpMyAdmin > Import > choose this file > Go
-- WARNING: importing again deletes all AKOUM data and starts fresh.
-- No accounts are stored here. Create your admin with: npm run create-admin
CREATE DATABASE IF NOT EXISTS akoum_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE akoum_db;

-- tutor tables from the earlier version are removed too
DROP VIEW IF EXISTS tutor_overview;

DROP TABLE IF EXISTS student_monthly_plans,
monthly_grade_prices,
tutor_attendance,
attendance,
payments,
expenses,
reviews,
favorites,
bookings,
messages,
tutor_slots,
tutor_subjects,
tutors,
subjects,
users;

CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    -- bcrypt, never plain text
    phone VARCHAR(20) NULL,
    role ENUM('admin', 'student') NOT NULL DEFAULT 'student',
    grade VARCHAR(30) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB;

CREATE TABLE monthly_grade_prices (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    grade_name VARCHAR(30) NOT NULL UNIQUE,
    monthly_price DECIMAL(10, 2) NOT NULL,
    CONSTRAINT chk_monthly_grade_price CHECK (monthly_price > 0)
) ENGINE = InnoDB;

CREATE TABLE student_monthly_plans (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_id INT UNSIGNED NOT NULL,
    plan_month DATE NOT NULL,
    grade_name VARCHAR(30) NOT NULL,
    monthly_price DECIMAL(10, 2) NOT NULL,
    subject_details VARCHAR(200) NULL,
    payment_status ENUM('unpaid', 'paid') NOT NULL DEFAULT 'unpaid',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_student_plan_month (student_id, plan_month),
    CONSTRAINT chk_student_plan_month_start CHECK (DAY(plan_month) = 1),
    CONSTRAINT chk_student_plan_price CHECK (monthly_price > 0),
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE = InnoDB;

INSERT INTO
    monthly_grade_prices (grade_name, monthly_price)
VALUES
    ('KG1', 80),
    ('KG2', 80),
    ('KG3', 80),
    ('Grade 1', 100),
    ('Grade 2', 100),
    ('Grade 3', 100),
    ('Grade 4', 100),
    ('Grade 5', 100),
    ('Grade 6', 100),
    ('Grade 7', 120),
    ('Grade 8', 140),
    ('Grade 9', 160),
    ('Grade 10', 180),
    ('Grade 11', 200),
    ('Grade 12', 220);

CREATE TABLE subjects (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(60) NOT NULL UNIQUE
) ENGINE = InnoDB;

CREATE TABLE bookings (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_id INT UNSIGNED NOT NULL,
    subject_id INT UNSIGNED NOT NULL,
    session_date DATE NOT NULL,
    session_time TIME NOT NULL,
    session_type ENUM('In person', 'Online') NOT NULL DEFAULT 'In person',
    status ENUM('pending', 'confirmed', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
    price DECIMAL(8, 2) NOT NULL DEFAULT 0,
    -- price for an individually booked session
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- NULL when cancelled, so the same time can be booked again
    slot_taken TINYINT AS (IF(status = 'cancelled', NULL, 1)) STORED,
    UNIQUE KEY uq_student_slot (
        student_id,
        session_date,
        session_time,
        slot_taken
    ),
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE RESTRICT
) ENGINE = InnoDB;

CREATE TABLE attendance (
    booking_id INT UNSIGNED PRIMARY KEY,
    status ENUM('present', 'absent') NOT NULL,
    marked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE tutor_attendance (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tutor_name VARCHAR(100) NOT NULL,
    attended_on DATE NOT NULL,
    status ENUM('present', 'absent', 'late', 'excused') NOT NULL,
    notes VARCHAR(200) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB;

-- Money coming in. Kept even if the student or booking is deleted.
CREATE TABLE payments (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_id INT UNSIGNED NULL,
    booking_id INT UNSIGNED NULL,
    amount DECIMAL(10, 2) NOT NULL,
    method ENUM('Cash', 'Card', 'Transfer') NOT NULL DEFAULT 'Cash',
    paid_on DATE NOT NULL,
    note VARCHAR(200) NULL,
    CONSTRAINT chk_payment CHECK (amount > 0),
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE
    SET
        NULL,
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE
    SET
        NULL
) ENGINE = InnoDB;

-- Money going out
CREATE TABLE expenses (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    category ENUM(
        'Salaries',
        'Rent',
        'Electricity',
        'Internet',
        'Supplies',
        'Maintenance',
        'Other'
    ) NOT NULL,
    description VARCHAR(200) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    spent_on DATE NOT NULL,
    CONSTRAINT chk_expense CHECK (amount > 0)
) ENGINE = InnoDB;

CREATE TABLE messages (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    subject ENUM('General question', 'Book a session', 'Other') NOT NULL DEFAULT 'General question',
    message VARCHAR(500) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB;

-- Starting subjects.
INSERT INTO
    subjects (name)
VALUES
    ('Mathematics'),
    ('Physics'),
    ('Computer Science'),
    ('English'),
    ('Arabic'),
    ('History'),
    ('Chemistry'),
    ('Biology');