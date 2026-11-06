CREATE TABLE IF NOT EXISTS notification_event_state (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  event_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  signature CHAR(64) CHARACTER SET ascii NOT NULL,
  generation CHAR(36) CHARACTER SET ascii NOT NULL,
  PRIMARY KEY (user_id,event_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS notification_subscriptions (
  installation_id CHAR(36) CHARACTER SET ascii PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  session_hash CHAR(64) CHARACTER SET ascii NOT NULL,
  subscription JSON NOT NULL,
  language ENUM('en','it') NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX (user_id), INDEX (session_hash)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS notification_schedules (
  id CHAR(36) CHARACTER SET ascii PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  event_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  reminder_id CHAR(36) CHARACTER SET ascii NOT NULL,
  generation CHAR(36) CHARACTER SET ascii NOT NULL,
  due_at BIGINT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY (user_id,event_id,generation,reminder_id),
  INDEX (user_id,active,due_at)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS notification_deliveries (
  id CHAR(36) CHARACTER SET ascii PRIMARY KEY,
  schedule_id CHAR(36) CHARACTER SET ascii NOT NULL,
  installation_id CHAR(36) CHARACTER SET ascii NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  status ENUM('pending','sending','sent','expired','cancelled','failed') NOT NULL DEFAULT 'pending',
  attempts INT NOT NULL DEFAULT 0,
  next_attempt BIGINT NOT NULL,
  lease_token CHAR(36) CHARACTER SET ascii NULL,
  lease_until BIGINT NULL,
  accepted_at BIGINT NULL,
  FOREIGN KEY (schedule_id) REFERENCES notification_schedules(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY (schedule_id,installation_id),
  INDEX (status,next_attempt,lease_until)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS notification_attempts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  delivery_id CHAR(36) CHARACTER SET ascii NOT NULL,
  attempted_at BIGINT NOT NULL,
  status_code SMALLINT NULL,
  outcome ENUM('accepted','retry','expired','failed','gone') NOT NULL,
  FOREIGN KEY (delivery_id) REFERENCES notification_deliveries(id) ON DELETE CASCADE
) ENGINE=InnoDB;
