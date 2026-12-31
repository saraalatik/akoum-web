-- Back up akoum_db before running this migration.
-- Legacy booking and attendance tables are preserved; the new admin UI no longer uses them.
USE akoum_db;

CREATE TABLE IF NOT EXISTS center_tutors (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB;

SET @copy_legacy_tutors = IF(
    EXISTS(
        SELECT 1
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = 'tutors'
            AND COLUMN_NAME = 'name'
    ),
    CONCAT(
        'INSERT IGNORE INTO center_tutors (name) SELECT DISTINCT TRIM(name) ',
        'FROM tutors WHERE TRIM(name) <> ',
        CHAR(39), CHAR(39)
    ),
    'SELECT 1'
);
PREPARE copy_legacy_tutors_statement FROM @copy_legacy_tutors;
EXECUTE copy_legacy_tutors_statement;
DEALLOCATE PREPARE copy_legacy_tutors_statement;

CREATE TABLE IF NOT EXISTS tutor_attendance (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tutor_name VARCHAR(100) NOT NULL,
    attended_on DATE NOT NULL,
    status ENUM('present', 'absent', 'late', 'excused') NOT NULL,
    notes VARCHAR(200) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB;

INSERT IGNORE INTO center_tutors (name)
SELECT DISTINCT TRIM(tutor_name)
FROM tutor_attendance
WHERE TRIM(tutor_name) <> '';

CREATE TABLE IF NOT EXISTS student_daily_attendance (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_id INT UNSIGNED NOT NULL,
    attended_on DATE NOT NULL,
    status ENUM('present', 'absent') NOT NULL,
    marked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_student_attendance_date (student_id, attended_on),
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS tutor_daily_attendance (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tutor_id INT UNSIGNED NOT NULL,
    attended_on DATE NOT NULL,
    status ENUM('present', 'absent') NOT NULL,
    notes VARCHAR(200) NULL,
    marked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_tutor_attendance_date (tutor_id, attended_on),
    FOREIGN KEY (tutor_id) REFERENCES center_tutors(id) ON DELETE RESTRICT
) ENGINE = InnoDB;

SET @old_tutor_attendance_fk = (
    SELECT CONSTRAINT_NAME
    FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'tutor_daily_attendance'
        AND COLUMN_NAME = 'tutor_id'
        AND REFERENCED_TABLE_NAME IS NOT NULL
        AND REFERENCED_TABLE_NAME <> 'center_tutors'
    LIMIT 1
);
SET @drop_old_tutor_attendance_fk = IF(
    @old_tutor_attendance_fk IS NULL,
    'SELECT 1',
    CONCAT('ALTER TABLE tutor_daily_attendance DROP FOREIGN KEY `', @old_tutor_attendance_fk, '`')
);
PREPARE drop_old_tutor_attendance_fk_statement FROM @drop_old_tutor_attendance_fk;
EXECUTE drop_old_tutor_attendance_fk_statement;
DEALLOCATE PREPARE drop_old_tutor_attendance_fk_statement;

SET @add_tutor_attendance_fk = IF(
    EXISTS(
        SELECT 1
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = 'tutor_daily_attendance'
            AND COLUMN_NAME = 'tutor_id'
            AND REFERENCED_TABLE_NAME = 'center_tutors'
    ),
    'SELECT 1',
    'ALTER TABLE tutor_daily_attendance ADD CONSTRAINT fk_tutor_daily_attendance_center_tutors FOREIGN KEY (tutor_id) REFERENCES center_tutors(id) ON DELETE RESTRICT'
);
PREPARE add_tutor_attendance_fk_statement FROM @add_tutor_attendance_fk;
EXECUTE add_tutor_attendance_fk_statement;
DEALLOCATE PREPARE add_tutor_attendance_fk_statement;

ALTER TABLE messages
    MODIFY COLUMN subject ENUM('General question', 'Monthly plan', 'Book a session', 'Other')
    NOT NULL DEFAULT 'General question';
