import mysql from 'mysql2/promise';

let pool: mysql.Pool;

export function getPool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.MYSQL_HOST || '127.0.0.1',
      port: Number(process.env.MYSQL_PORT) || 3306,
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'currency_exchange',
      waitForConnections: true,
      connectionLimit: 10,
    });
  }
  return pool;
}

export async function initDatabase() {
  const db = getPool();
  const conn = await db.getConnection();

  await conn.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS currencies (
      id INT AUTO_INCREMENT PRIMARY KEY,
      code VARCHAR(10) NOT NULL UNIQUE,
      name VARCHAR(100) NOT NULL,
      symbol VARCHAR(10) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS exchange_rates (
      id INT AUTO_INCREMENT PRIMARY KEY,
      base_currency_code VARCHAR(10) NOT NULL,
      target_currency_code VARCHAR(10) NOT NULL,
      rate DECIMAL(20,10) NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (base_currency_code) REFERENCES currencies(code) ON DELETE CASCADE,
      FOREIGN KEY (target_currency_code) REFERENCES currencies(code) ON DELETE CASCADE,
      UNIQUE KEY unique_pair (base_currency_code, target_currency_code)
    )
  `);

  await conn.query(`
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
    )
  `);

  await conn.query(`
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
    )
  `);

  conn.release();
  console.log('Database tables initialised');
}

export default getPool;
