-- Back up akoum_db before running this migration.
-- Run once on an existing database; this preserves users and other records.
USE akoum_db;

ALTER TABLE users
    ADD COLUMN username VARCHAR(50) NULL AFTER full_name;

UPDATE users
SET username = CONCAT('user', id)
WHERE username IS NULL OR TRIM(username) = '';

ALTER TABLE users
    MODIFY username VARCHAR(50) NOT NULL,
    ADD UNIQUE KEY uq_users_username (username),
    DROP INDEX email,
    DROP COLUMN email;

CREATE TABLE IF NOT EXISTS tutor_attendance (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tutor_name VARCHAR(100) NOT NULL,
    attended_on DATE NOT NULL,
    status ENUM('present', 'absent', 'late', 'excused') NOT NULL,
    notes VARCHAR(200) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB;
