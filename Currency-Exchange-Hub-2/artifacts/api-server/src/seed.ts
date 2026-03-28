import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

async function seed() {
  const pool = mysql.createPool({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'currency_exchange',
  });

  console.log('Seeding database...');

  const [existingUsers] = await pool.query('SELECT id FROM users WHERE username = ?', ['admin']) as any;
  if (existingUsers.length === 0) {
    const adminPassword = await bcrypt.hash('admin123', 10);
    const userPassword = await bcrypt.hash('user123', 10);
    await pool.query('INSERT INTO users (username, password, role) VALUES (?, ?, ?), (?, ?, ?)', [
      'admin', adminPassword, 'admin',
      'demo', userPassword, 'user',
    ]);
    console.log('Users seeded');
  } else {
    console.log('Users already exist, skipping...');
  }

  const [existingCurrencies] = await pool.query('SELECT id FROM currencies LIMIT 1') as any;
  if (existingCurrencies.length === 0) {
    await pool.query(`INSERT INTO currencies (code, name, symbol) VALUES 
      ('USD', 'US Dollar', '$'), ('EUR', 'Euro', '€'), ('GBP', 'British Pound', '£'),
      ('JPY', 'Japanese Yen', '¥'), ('CAD', 'Canadian Dollar', 'CA$'), ('AUD', 'Australian Dollar', 'A$'),
      ('CHF', 'Swiss Franc', 'CHF'), ('CNY', 'Chinese Yuan', '¥'), ('INR', 'Indian Rupee', '₹'),
      ('BRL', 'Brazilian Real', 'R$'), ('MXN', 'Mexican Peso', 'MX$'), ('KRW', 'South Korean Won', '₩'),
      ('SGD', 'Singapore Dollar', 'S$'), ('HKD', 'Hong Kong Dollar', 'HK$'), ('SEK', 'Swedish Krona', 'kr')`);
    console.log('Currencies seeded');

    await pool.query(`INSERT INTO exchange_rates (base_currency_code, target_currency_code, rate) VALUES
      ('USD', 'EUR', 0.9200), ('USD', 'GBP', 0.7900), ('USD', 'JPY', 149.50),
      ('USD', 'CAD', 1.3600), ('USD', 'AUD', 1.5300), ('USD', 'CHF', 0.8900),
      ('USD', 'CNY', 7.2400), ('USD', 'INR', 83.20), ('USD', 'BRL', 4.9700),
      ('USD', 'MXN', 17.15), ('USD', 'KRW', 1325.00), ('USD', 'SGD', 1.3400),
      ('USD', 'HKD', 7.8200), ('USD', 'SEK', 10.42),
      ('EUR', 'USD', 1.0870), ('EUR', 'GBP', 0.8587),
      ('GBP', 'USD', 1.2658), ('GBP', 'EUR', 1.1647),
      ('JPY', 'USD', 0.006689)`);
    console.log('Exchange rates seeded');
  } else {
    console.log('Currencies already exist, skipping...');
  }

  console.log('Seeding complete!');
  await pool.end();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
