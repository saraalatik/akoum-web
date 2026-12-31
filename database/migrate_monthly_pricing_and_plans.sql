-- Back up akoum_db before running this migration.
-- Safe to rerun: grade prices are only inserted when they do not already exist.
-- Existing per-subject price values are preserved but no longer used by the app.
USE akoum_db;

CREATE TABLE IF NOT EXISTS monthly_grade_prices (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    grade_name VARCHAR(30) NOT NULL UNIQUE,
    monthly_price DECIMAL(10, 2) NOT NULL,
    CONSTRAINT chk_monthly_grade_price CHECK (monthly_price > 0)
) ENGINE = InnoDB;

INSERT IGNORE INTO monthly_grade_prices (grade_name, monthly_price)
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

CREATE TABLE IF NOT EXISTS student_monthly_plans (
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
