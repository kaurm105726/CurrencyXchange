import app from './app';
import { initDatabase } from './models/database';

const PORT = process.env.PORT || '8080';

async function start() {
  await initDatabase();
  app.listen(Number(PORT), () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
