USE intern2_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS ss_activity_logs, ss_notifications, ss_certificates, ss_reviews, ss_messages, ss_sessions, ss_exchange_requests, ss_user_certificates, ss_user_skills, ss_skills, ss_users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE ss_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('learner','mentor','admin') NOT NULL DEFAULT 'learner',
  status ENUM('pending','active','suspended','rejected') NOT NULL DEFAULT 'pending',
  email_verified_at DATETIME NULL,
  email_verification_token VARCHAR(80) NULL,
  password_reset_token VARCHAR(80) NULL,
  password_reset_expires DATETIME NULL,
  profile_photo VARCHAR(255) NULL,
  bio TEXT NULL,
  department VARCHAR(120) NULL,
  college VARCHAR(160) NULL,
  experience_level ENUM('beginner','intermediate','advanced','expert') DEFAULT 'beginner',
  linkedin_url VARCHAR(255) NULL,
  github_url VARCHAR(255) NULL,
  portfolio_url VARCHAR(255) NULL,
  xp INT NOT NULL DEFAULT 0,
  badge ENUM('Beginner','Contributor','Mentor','Expert','Skill Master') NOT NULL DEFAULT 'Beginner',
  approved_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role_status (role,status),
  INDEX idx_users_xp (xp)
);

CREATE TABLE ss_skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(100) NOT NULL,
  description TEXT NULL,
  level ENUM('beginner','intermediate','advanced','expert') DEFAULT 'beginner',
  experience VARCHAR(120) NULL,
  popularity_score INT NOT NULL DEFAULT 0,
  created_by INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_skill_name (name),
  INDEX idx_skills_category (category),
  FOREIGN KEY (created_by) REFERENCES ss_users(id) ON DELETE SET NULL
);

CREATE TABLE ss_user_skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  skill_id INT NOT NULL,
  type ENUM('offered','wanted') NOT NULL,
  level ENUM('beginner','intermediate','advanced','expert') DEFAULT 'beginner',
  experience VARCHAR(120) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_skill_type (user_id,skill_id,type),
  INDEX idx_user_skills_lookup (skill_id,type),
  FOREIGN KEY (user_id) REFERENCES ss_users(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES ss_skills(id) ON DELETE CASCADE
);

CREATE TABLE ss_user_certificates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(160) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES ss_users(id) ON DELETE CASCADE
);

CREATE TABLE ss_exchange_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  requester_id INT NOT NULL,
  receiver_id INT NOT NULL,
  offered_skill_id INT NOT NULL,
  wanted_skill_id INT NOT NULL,
  message TEXT NULL,
  status ENUM('pending','accepted','rejected','cancelled','completed') NOT NULL DEFAULT 'pending',
  responded_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_exchange_users (requester_id,receiver_id,status),
  FOREIGN KEY (requester_id) REFERENCES ss_users(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES ss_users(id) ON DELETE CASCADE,
  FOREIGN KEY (offered_skill_id) REFERENCES ss_skills(id),
  FOREIGN KEY (wanted_skill_id) REFERENCES ss_skills(id)
);

CREATE TABLE ss_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exchange_id INT NOT NULL,
  mentor_id INT NOT NULL,
  learner_id INT NOT NULL,
  skill_id INT NOT NULL,
  session_date DATE NOT NULL,
  session_time TIME NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 60,
  meeting_link VARCHAR(255) NULL,
  notes TEXT NULL,
  status ENUM('upcoming','completed','cancelled') NOT NULL DEFAULT 'upcoming',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sessions_calendar (session_date,status),
  FOREIGN KEY (exchange_id) REFERENCES ss_exchange_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (mentor_id) REFERENCES ss_users(id),
  FOREIGN KEY (learner_id) REFERENCES ss_users(id),
  FOREIGN KEY (skill_id) REFERENCES ss_skills(id)
);

CREATE TABLE ss_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exchange_id INT NOT NULL,
  sender_id INT NOT NULL,
  receiver_id INT NOT NULL,
  body TEXT NOT NULL,
  read_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_messages_exchange (exchange_id,created_at),
  FOREIGN KEY (exchange_id) REFERENCES ss_exchange_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES ss_users(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES ss_users(id) ON DELETE CASCADE
);

CREATE TABLE ss_reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id INT NOT NULL,
  reviewer_id INT NOT NULL,
  reviewee_id INT NOT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_review_once (session_id,reviewer_id,reviewee_id),
  INDEX idx_reviews_rating (reviewee_id,rating),
  FOREIGN KEY (session_id) REFERENCES ss_sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES ss_users(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewee_id) REFERENCES ss_users(id) ON DELETE CASCADE
);

CREATE TABLE ss_certificates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  mentor_id INT NOT NULL,
  skill_id INT NOT NULL,
  session_id INT NULL,
  file_path VARCHAR(255) NOT NULL,
  issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES ss_users(id) ON DELETE CASCADE,
  FOREIGN KEY (mentor_id) REFERENCES ss_users(id),
  FOREIGN KEY (skill_id) REFERENCES ss_skills(id),
  FOREIGN KEY (session_id) REFERENCES ss_sessions(id) ON DELETE SET NULL
);

CREATE TABLE ss_notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type VARCHAR(80) NOT NULL,
  title VARCHAR(160) NOT NULL,
  body TEXT NOT NULL,
  meta_json JSON NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notifications_user (user_id,is_read,created_at),
  FOREIGN KEY (user_id) REFERENCES ss_users(id) ON DELETE CASCADE
);

CREATE TABLE ss_activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor_id INT NULL,
  action VARCHAR(120) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (actor_id) REFERENCES ss_users(id) ON DELETE SET NULL
);

INSERT INTO ss_users (id,full_name,email,password_hash,role,status,email_verified_at,bio,department,college,experience_level,xp,badge,approved_at) VALUES
(1,'SkillSwap Admin','admin@skillswap.local','$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy','admin','active',NOW(),'Platform administrator','Computer Science','SkillSwap University','expert',950,'Skill Master',NOW()),
(2,'Aarav Mehta','aarav@example.com','$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy','mentor','active',NOW(),'Frontend mentor who loves design systems.','IT','SkillSwap University','advanced',620,'Expert',NOW()),
(3,'Diya Sharma','diya@example.com','$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy','learner','active',NOW(),'Graphic designer learning full stack development.','Design','SkillSwap University','intermediate',390,'Contributor',NOW());

INSERT INTO ss_skills (id,name,category,description,level,experience,popularity_score,created_by) VALUES
(1,'Web Development','Technology','Build responsive applications with HTML, CSS, JavaScript and backend APIs.','advanced','3 years',96,2),
(2,'UI/UX Design','Design','Research, wireframe, prototype and ship usable digital products.','advanced','2 years',91,3),
(3,'Graphic Design','Design','Brand assets, posters, social media creatives and visual systems.','intermediate','2 years',82,3),
(4,'Python','Programming','Python fundamentals, automation and data workflows.','intermediate','2 years',88,2),
(5,'Java','Programming','OOP, collections, JDBC and backend foundations.','intermediate','1 year',72,2),
(6,'Data Science','Analytics','Data cleaning, visualization, models and insights.','advanced','2 years',86,2),
(7,'Digital Marketing','Business','SEO, campaigns, funnels, analytics and content strategy.','beginner','1 year',69,3);

INSERT INTO ss_user_skills (user_id,skill_id,type,level,experience) VALUES
(2,1,'offered','advanced','3 years'),(2,2,'wanted','intermediate','6 months'),(3,3,'offered','advanced','2 years'),(3,1,'wanted','beginner','new');

INSERT INTO ss_exchange_requests (id,requester_id,receiver_id,offered_skill_id,wanted_skill_id,message,status,responded_at) VALUES
(1,3,2,3,1,'I can help with graphic design in exchange for web development mentoring.','accepted',NOW());

INSERT INTO ss_sessions (id,exchange_id,mentor_id,learner_id,skill_id,session_date,session_time,duration_minutes,meeting_link,notes,status) VALUES
(1,1,2,3,1,CURDATE(),ADDTIME(CURTIME(),'01:00:00'),60,'https://meet.example.com/skillswap-demo','Intro to responsive layouts','upcoming');

INSERT INTO ss_reviews (session_id,reviewer_id,reviewee_id,rating,comment) VALUES
(1,3,2,5,'Clear explanations and practical examples.');
