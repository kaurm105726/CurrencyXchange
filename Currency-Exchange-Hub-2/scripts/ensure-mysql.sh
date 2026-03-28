#!/bin/bash
# Check if MySQL is running, start it if not
# Usage: bash scripts/ensure-mysql.sh

if mysqladmin ping -h 127.0.0.1 --silent 2>/dev/null; then
  echo "MySQL already running"
  exit 0
fi

echo "MySQL not running, attempting to start..."

if command -v systemctl &>/dev/null; then
  sudo systemctl start mysql 2>/dev/null || sudo systemctl start mysqld 2>/dev/null
elif command -v brew &>/dev/null; then
  brew services start mysql 2>/dev/null
else
  echo "Could not start MySQL automatically. Please start it manually."
  exit 1
fi

for i in $(seq 1 15); do
  sleep 1
  if mysqladmin ping -h 127.0.0.1 --silent 2>/dev/null; then
    echo "MySQL ready (took ${i}s)"
    mysql -u root -h 127.0.0.1 -e "CREATE DATABASE IF NOT EXISTS currency_exchange;" 2>/dev/null
    exit 0
  fi
done

echo "MySQL failed to start"
exit 1
