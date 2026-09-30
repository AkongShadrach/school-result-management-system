-- School Result Management System
-- MySQL/MariaDB production-oriented schema test
-- Compatible target: MariaDB 10.4+ / MySQL 8+
-- IMPORTANT: Test database only. Do not import real student data yet.

CREATE DATABASE IF NOT EXISTS school_results
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE school_results;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS system_settings;
DROP TABLE IF EXISTS result_pins;
DROP TABLE IF EXISTS results;
DROP TABLE IF EXISTS principal_remarks;
DROP TABLE IF EXISTS class_remarks;
DROP TABLE IF EXISTS psychomotor_assessments;
DROP TABLE IF EXISTS scores;
DROP TABLE IF EXISTS teacher_subject_assignments;
DROP TABLE IF EXISTS subjects;
DROP TABLE IF EXISTS student_class_assignments;
DROP TABLE IF EXISTS classes;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS teachers;
DROP TABLE IF EXISTS terms;
DROP TABLE IF EXISTS academic_sessions;
DROP TABLE IF EXISTS user_profiles;
DROP TABLE IF EXISTS schools;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE schools (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  address VARCHAR(255) NULL,
  phone VARCHAR(50) NULL,
  email VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE academic_sessions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(50) NOT NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  status ENUM('open','closed','archived') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_session_school_name (school_id, name),
  CONSTRAINT fk_session_school FOREIGN KEY (school_id) REFERENCES schools(id)
) ENGINE=InnoDB;

CREATE TABLE terms (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_id BIGINT UNSIGNED NOT NULL,
  name ENUM('first','second','third') NOT NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  entry_open TINYINT(1) NOT NULL DEFAULT 1,
  result_status ENUM('draft','under_review','approved','published','locked') NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_term_session_name (session_id, name),
  CONSTRAINT fk_term_session FOREIGN KEY (session_id) REFERENCES academic_sessions(id)
) ENGINE=InnoDB;

CREATE TABLE classes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(100) NOT NULL,
  arm VARCHAR(50) NULL,
  level_order INT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_class_school_name_arm (school_id, name, arm),
  CONSTRAINT fk_class_school FOREIGN KEY (school_id) REFERENCES schools(id)
) ENGINE=InnoDB;

CREATE TABLE students (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  admission_no VARCHAR(50) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  middle_name VARCHAR(100) NULL,
  last_name VARCHAR(100) NOT NULL,
  gender ENUM('male','female','other') NULL,
  date_of_birth DATE NULL,
  status ENUM('active','promoted','transferred','graduated','exited') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_student_school_admission (school_id, admission_no),
  CONSTRAINT fk_student_school FOREIGN KEY (school_id) REFERENCES schools(id)
) ENGINE=InnoDB;

CREATE TABLE student_class_assignments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  class_id BIGINT UNSIGNED NOT NULL,
  session_id BIGINT UNSIGNED NOT NULL,
  term_id BIGINT UNSIGNED NOT NULL,
  status ENUM('active','completed','withdrawn') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_student_class_term (student_id, term_id),
  CONSTRAINT fk_sca_student FOREIGN KEY (student_id) REFERENCES students(id),
  CONSTRAINT fk_sca_class FOREIGN KEY (class_id) REFERENCES classes(id),
  CONSTRAINT fk_sca_session FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
  CONSTRAINT fk_sca_term FOREIGN KEY (term_id) REFERENCES terms(id)
) ENGINE=InnoDB;

CREATE TABLE teachers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  user_id CHAR(36) NULL,
  full_name VARCHAR(200) NOT NULL,
  email VARCHAR(255) NULL,
  phone VARCHAR(50) NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_teacher_user (user_id),
  CONSTRAINT fk_teacher_school FOREIGN KEY (school_id) REFERENCES schools(id)
) ENGINE=InnoDB;

CREATE TABLE subjects (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL,
  code VARCHAR(50) NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_subject_school_name (school_id, name),
  CONSTRAINT fk_subject_school FOREIGN KEY (school_id) REFERENCES schools(id)
) ENGINE=InnoDB;

CREATE TABLE teacher_subject_assignments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  teacher_id BIGINT UNSIGNED NOT NULL,
  subject_id BIGINT UNSIGNED NOT NULL,
  class_id BIGINT UNSIGNED NOT NULL,
  session_id BIGINT UNSIGNED NOT NULL,
  term_id BIGINT UNSIGNED NOT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_teacher_subject_class_term
    (teacher_id, subject_id, class_id, term_id),
  CONSTRAINT fk_tsa_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(id),
  CONSTRAINT fk_tsa_subject FOREIGN KEY (subject_id) REFERENCES subjects(id),
  CONSTRAINT fk_tsa_class FOREIGN KEY (class_id) REFERENCES classes(id),
  CONSTRAINT fk_tsa_session FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
  CONSTRAINT fk_tsa_term FOREIGN KEY (term_id) REFERENCES terms(id)
) ENGINE=InnoDB;

CREATE TABLE scores (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  subject_id BIGINT UNSIGNED NOT NULL,
  class_id BIGINT UNSIGNED NOT NULL,
  session_id BIGINT UNSIGNED NOT NULL,
  term_id BIGINT UNSIGNED NOT NULL,
  ca1 DECIMAL(6,2) NULL,
  ca2 DECIMAL(6,2) NULL,
  exam DECIMAL(6,2) NULL,
  total DECIMAL(6,2) NULL,
  grade VARCHAR(10) NULL,
  remark VARCHAR(100) NULL,
  status ENUM('draft','submitted','returned','approved','locked') NOT NULL DEFAULT 'draft',
  entered_by BIGINT UNSIGNED NULL,
  updated_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_score_student_subject_term (student_id, subject_id, term_id),
  CONSTRAINT fk_score_student FOREIGN KEY (student_id) REFERENCES students(id),
  CONSTRAINT fk_score_subject FOREIGN KEY (subject_id) REFERENCES subjects(id),
  CONSTRAINT fk_score_class FOREIGN KEY (class_id) REFERENCES classes(id),
  CONSTRAINT fk_score_session FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
  CONSTRAINT fk_score_term FOREIGN KEY (term_id) REFERENCES terms(id)
) ENGINE=InnoDB;

CREATE TABLE psychomotor_assessments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  class_id BIGINT UNSIGNED NOT NULL,
  session_id BIGINT UNSIGNED NOT NULL,
  term_id BIGINT UNSIGNED NOT NULL,
  punctuality VARCHAR(30) NULL,
  neatness VARCHAR(30) NULL,
  attentiveness VARCHAR(30) NULL,
  teamwork VARCHAR(30) NULL,
  leadership VARCHAR(30) NULL,
  honesty VARCHAR(30) NULL,
  general_remark TEXT NULL,
  status ENUM('draft','submitted','approved','locked') NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_psycho_student_term (student_id, term_id),
  CONSTRAINT fk_psycho_student FOREIGN KEY (student_id) REFERENCES students(id),
  CONSTRAINT fk_psycho_class FOREIGN KEY (class_id) REFERENCES classes(id),
  CONSTRAINT fk_psycho_session FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
  CONSTRAINT fk_psycho_term FOREIGN KEY (term_id) REFERENCES terms(id)
) ENGINE=InnoDB;

CREATE TABLE class_remarks (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  class_id BIGINT UNSIGNED NOT NULL,
  session_id BIGINT UNSIGNED NOT NULL,
  term_id BIGINT UNSIGNED NOT NULL,
  remark TEXT NULL,
  status ENUM('draft','submitted','approved','locked') NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_class_remark_student_term (student_id, term_id),
  CONSTRAINT fk_class_remark_student FOREIGN KEY (student_id) REFERENCES students(id),
  CONSTRAINT fk_class_remark_class FOREIGN KEY (class_id) REFERENCES classes(id),
  CONSTRAINT fk_class_remark_session FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
  CONSTRAINT fk_class_remark_term FOREIGN KEY (term_id) REFERENCES terms(id)
) ENGINE=InnoDB;

CREATE TABLE principal_remarks (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  class_id BIGINT UNSIGNED NOT NULL,
  session_id BIGINT UNSIGNED NOT NULL,
  term_id BIGINT UNSIGNED NOT NULL,
  remark TEXT NULL,
  approved_by BIGINT UNSIGNED NULL,
  approved_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_principal_remark_student_term (student_id, term_id),
  CONSTRAINT fk_principal_remark_student FOREIGN KEY (student_id) REFERENCES students(id),
  CONSTRAINT fk_principal_remark_class FOREIGN KEY (class_id) REFERENCES classes(id),
  CONSTRAINT fk_principal_remark_session FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
  CONSTRAINT fk_principal_remark_term FOREIGN KEY (term_id) REFERENCES terms(id)
) ENGINE=InnoDB;

CREATE TABLE results (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  class_id BIGINT UNSIGNED NOT NULL,
  session_id BIGINT UNSIGNED NOT NULL,
  term_id BIGINT UNSIGNED NOT NULL,
  total_score DECIMAL(10,2) NULL,
  average_score DECIMAL(6,2) NULL,
  position INT NULL,
  status ENUM('draft','submitted','under_review','approved','published','locked') NOT NULL DEFAULT 'draft',
  class_teacher_remark TEXT NULL,
  principal_remark TEXT NULL,
  submitted_at DATETIME NULL,
  approved_at DATETIME NULL,
  published_at DATETIME NULL,
  locked_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_result_student_term (student_id, term_id),
  CONSTRAINT fk_result_student FOREIGN KEY (student_id) REFERENCES students(id),
  CONSTRAINT fk_result_class FOREIGN KEY (class_id) REFERENCES classes(id),
  CONSTRAINT fk_result_session FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
  CONSTRAINT fk_result_term FOREIGN KEY (term_id) REFERENCES terms(id)
) ENGINE=InnoDB;

CREATE TABLE result_pins (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  pin_hash VARCHAR(255) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  expires_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pin_student (student_id),
  CONSTRAINT fk_pin_student FOREIGN KEY (student_id) REFERENCES students(id)
) ENGINE=InnoDB;

CREATE TABLE user_profiles (
  id CHAR(36) PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  full_name VARCHAR(200) NOT NULL,
  email VARCHAR(255) NOT NULL,
  role ENUM('super_admin','principal','class_teacher','subject_teacher','parent') NOT NULL,
  teacher_id BIGINT UNSIGNED NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_profile_email (email),
  CONSTRAINT fk_profile_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_profile_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(id)
) ENGINE=InnoDB;

CREATE TABLE system_settings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_setting_school_key (school_id, setting_key),
  CONSTRAINT fk_setting_school FOREIGN KEY (school_id) REFERENCES schools(id)
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NOT NULL,
  user_id CHAR(36) NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(100) NOT NULL,
  entity_id VARCHAR(100) NULL,
  description TEXT NULL,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_school_created (school_id, created_at),
  KEY idx_audit_entity (entity_type, entity_id),
  CONSTRAINT fk_audit_school FOREIGN KEY (school_id) REFERENCES schools(id),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES user_profiles(id)
) ENGINE=InnoDB;

CREATE INDEX idx_students_school_status ON students (school_id, status);
CREATE INDEX idx_sca_class_term ON student_class_assignments (class_id, term_id);
CREATE INDEX idx_tsa_teacher_term ON teacher_subject_assignments (teacher_id, term_id);
CREATE INDEX idx_scores_class_subject_term ON scores (class_id, subject_id, term_id);
CREATE INDEX idx_results_class_term_status ON results (class_id, term_id, status);

-- Basic demo school for schema testing only.
INSERT INTO schools (name, code)
VALUES ('Demo School', 'DEMO')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Verify table creation.
SELECT TABLE_NAME
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'school_results'
ORDER BY TABLE_NAME;
