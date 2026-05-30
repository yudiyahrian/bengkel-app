-- MySQL initialization script
CREATE DATABASE IF NOT EXISTS bengkel_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bengkel_db;

-- Grant permissions
GRANT ALL PRIVILEGES ON bengkel_db.* TO 'bengkel_user'@'%';
FLUSH PRIVILEGES;
