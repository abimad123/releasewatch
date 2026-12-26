import { connectDb } from './config/db.js';
import { loadEnv } from './config/env.js';
import app from './app.js';

async function startServer() {
  const env = loadEnv();
  await connectDb(env.mongoUri);
  app.listen(env.port, () => {
    console.log(`Server running on port ${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});