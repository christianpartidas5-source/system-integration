-- AplayLumina: Job Application Tracker
-- Activity #3. Can be imported more than once with no errors.
-- LOCAL (XAMPP): in phpMyAdmin create an empty database named "aplaylumina" (collation utf8mb4_unicode_ci),
-- click it, then use Import. Sharing a laptop? Use your own name and set it in api/config.local.php.
-- SERVER: the import goes into the database DeployHost already created for you, so there is no
-- CREATE DATABASE / USE line here on purpose.

DROP TABLE IF EXISTS interviews;
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS companies;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('student','placement_officer') NOT NULL DEFAULT 'student',
  program       VARCHAR(100) NULL
) ENGINE=InnoDB;

CREATE TABLE companies (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(150) NOT NULL,
  industry      VARCHAR(100) NULL,
  location      VARCHAR(150) NULL,
  contact_email VARCHAR(150) NULL,
  INDEX idx_company_name (name)
) ENGINE=InnoDB;

CREATE TABLE applications (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id      INT UNSIGNED NOT NULL,
  company_id   INT UNSIGNED NOT NULL,
  position     VARCHAR(150) NOT NULL,
  status       ENUM('applied','interview','offer','rejected') NOT NULL DEFAULT 'applied',
  date_applied DATE NOT NULL,
  notes        TEXT NULL,
  INDEX idx_app_user (user_id, status),
  CONSTRAINT fk_app_user    FOREIGN KEY (user_id)    REFERENCES users(id)     ON DELETE CASCADE,
  CONSTRAINT fk_app_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE interviews (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  application_id INT UNSIGNED NOT NULL,
  interview_date DATETIME NOT NULL,
  mode           ENUM('online','onsite','phone') NOT NULL DEFAULT 'online',
  location       VARCHAR(150) NULL,
  result         ENUM('pending','passed','failed') NOT NULL DEFAULT 'pending',
  notes          TEXT NULL,
  INDEX idx_int_app (application_id),
  CONSTRAINT fk_int_app FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------
-- SAMPLE DATA
-- Demo logins:  placement@lcc.test / placement123   (placement officer)
--               student1@lcc.test, student2@lcc.test, student3@lcc.test / student123
-- ---------------------------------------------------------------
INSERT INTO users (id, name, email, password_hash, role, program) VALUES
(1, 'Placement Office', 'placement@lcc.test', '$6$aplayLumina2$DP0JjO3SrRpAL2F7YdXE4i00yD4pSBsXy8FHl/QlDIBD08R0pibSkOXtGFbKPLACAr6VZIpSgeSEbBT7Pgk1Q0', 'placement_officer', NULL),
(2, 'Ana Reyes',  'student1@lcc.test', '$6$aplayLumina1$c/0T2DM/4dSfijxnyak1hgoBSw.Kp4B9sh9CIW5VZ7cqg4PuQM1.z0fr.wHrxvTZWRnvwQDuCY0M5bKFvTTBk/', 'student', 'BSIT'),
(3, 'Ben Cruz',   'student2@lcc.test', '$6$aplayLumina1$c/0T2DM/4dSfijxnyak1hgoBSw.Kp4B9sh9CIW5VZ7cqg4PuQM1.z0fr.wHrxvTZWRnvwQDuCY0M5bKFvTTBk/', 'student', 'BSCS'),
(4, 'Carla Lim',  'student3@lcc.test', '$6$aplayLumina1$c/0T2DM/4dSfijxnyak1hgoBSw.Kp4B9sh9CIW5VZ7cqg4PuQM1.z0fr.wHrxvTZWRnvwQDuCY0M5bKFvTTBk/', 'student', 'BSIT');

INSERT INTO companies (id, name, industry, location, contact_email) VALUES
(1, 'Accenture Philippines',        'IT Services',        'Cebu City',                'careers@accenture.example'),
(2, 'Concentrix',                   'BPO',                'Cagayan de Oro',           'hr@concentrix.example'),
(3, 'Del Monte Philippines',        'Food Manufacturing', 'Manolo Fortich, Bukidnon', 'jobs@delmonte.example'),
(4, 'Unused Test Company',          'Testing',            'Cagayan de Oro',           NULL);   -- no applications: it CAN be deleted (company 1-3 cannot)

-- Applications 1-3 belong to student1 (Ana), 4-5 to student2 (Ben), 6 to student3 (Carla).
-- PASS: Ana reads application 1.  FAIL: Ana reads application 4 (Ben's) -> 404.
INSERT INTO applications (id, user_id, company_id, position, status, date_applied, notes) VALUES
(1, 2, 1, 'Junior Web Developer', 'applied',   '2026-11-02', 'Waiting for HR reply.'),
(2, 2, 2, 'IT Support Associate', 'interview', '2026-10-20', 'Technical interview next week.'),
(3, 2, 3, 'Systems Trainee',      'offer',     '2026-10-05', 'Offer expires Dec 15.'),
(4, 3, 1, 'QA Tester',            'applied',   '2026-11-10', 'Private note of Ben.'),
(5, 3, 2, 'Data Encoder',         'rejected',  '2026-09-28', 'Private note of Ben.'),
(6, 4, 3, 'IT Assistant',         'offer',     '2026-10-12', 'Private note of Carla.');

INSERT INTO interviews (id, application_id, interview_date, mode, location, result, notes) VALUES
(1, 2, '2026-12-03 09:00:00', 'online', 'Google Meet', 'pending', 'Bring portfolio.'),
(2, 3, '2026-10-18 14:00:00', 'onsite', 'Manolo Fortich plant', 'passed', 'Went well.'),
(3, 5, '2026-10-02 10:30:00', 'phone',  NULL, 'failed', 'Private note of Ben.');
