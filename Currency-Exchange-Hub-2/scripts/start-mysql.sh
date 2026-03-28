#!/bin/bash
# Start MySQL server and create the database
# Usage: bash scripts/start-mysql.sh

echo "Starting MySQL server..."

# Check if MySQL is already running
if mysqladmin ping -h 127.0.0.1 --silent 2>/dev/null; then
  echo "MySQL is already running"
else
  # Start MySQL service (varies by OS)
  if command -v systemctl &>/dev/null; then
    sudo systemctl start mysql 2>/dev/null || sudo systemctl start mysqld 2>/dev/null
  elif command -v brew &>/dev/null; then
    brew services start mysql 2>/dev/null
  else
    echo "Please start MySQL manually before running this script"
    exit 1
  fi

  # Wait for MySQL to be ready
  for i in $(seq 1 15); do
    sleep 1
    if mysqladmin ping -h 127.0.0.1 --silent 2>/dev/null; then
      echo "MySQL ready (took ${i}s)"
      break
    fi
  done
fi

# Create the database
mysql -u root -h 127.0.0.1 -e "CREATE DATABASE IF NOT EXISTS currency_exchange;"

# Create tables
mysql -u root -h 127.0.0.1 currency_exchange <<'SQL'
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS currencies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  symbol VARCHAR(10) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exchange_rates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  base_currency_code VARCHAR(10) NOT NULL,
  target_currency_code VARCHAR(10) NOT NULL,
  rate DECIMAL(20,10) NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (base_currency_code) REFERENCES currencies(code) ON DELETE CASCADE,
  FOREIGN KEY (target_currency_code) REFERENCES currencies(code) ON DELETE CASCADE,
  UNIQUE KEY unique_pair (base_currency_code, target_currency_code)
);

CREATE TABLE IF NOT EXISTS conversions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  from_currency VARCHAR(10) NOT NULL,
  to_currency VARCHAR(10) NOT NULL,
  amount DECIMAL(20,4) NOT NULL,
  result DECIMAL(20,4) NOT NULL,
  rate_used DECIMAL(20,10) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS security_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_type VARCHAR(50) NOT NULL,
  ip_address VARCHAR(45),
  method VARCHAR(10),
  path VARCHAR(255),
  status_code INT,
  user_id INT,
  username VARCHAR(255),
  detail TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
SQL

echo "MySQL ready on port 3306 with database 'currency_exchange'"
