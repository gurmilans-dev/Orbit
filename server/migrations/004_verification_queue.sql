CREATE TABLE IF NOT EXISTS verification_requests LIKE recovery_requests;
INSERT IGNORE INTO recovery_queue_guard (id) VALUES (2);
