CREATE TABLE IF NOT EXISTS recovery_queue_guard (
  id TINYINT PRIMARY KEY
) ENGINE=InnoDB;
INSERT IGNORE INTO recovery_queue_guard (id) VALUES (1);
CREATE TABLE IF NOT EXISTS recovery_requests (
  address_hash CHAR(64) CHARACTER SET ascii PRIMARY KEY,
  email VARCHAR(254) NULL,
  request_id CHAR(36) CHARACTER SET ascii NOT NULL,
  status ENUM('pending','sending','done') NOT NULL,
  window_start BIGINT NOT NULL,
  requests INT UNSIGNED NOT NULL DEFAULT 1,
  requested_at BIGINT NOT NULL,
  expires_at BIGINT NOT NULL,
  attempts INT UNSIGNED NOT NULL DEFAULT 0,
  next_attempt BIGINT NOT NULL,
  lease_token CHAR(36) CHARACTER SET ascii NULL,
  lease_until BIGINT NULL,
  INDEX (status,next_attempt,lease_until),
  INDEX (expires_at)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS account_request_budgets (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  window_start BIGINT NOT NULL,
  requests INT UNSIGNED NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS account_sync_budgets (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  history_bytes BIGINT UNSIGNED NOT NULL DEFAULT 0,
  history_entries BIGINT UNSIGNED NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
