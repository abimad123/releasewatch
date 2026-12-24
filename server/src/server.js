import { connectDb } from './config/db.js';
import { loadEnv } from './config/env.js';
import app from './app.js';

const env = loadEnv();
connectDb(env.mongoUri);

app.listen(env.port, () => {
  console.log(`Server running on port ${env.port}`);
});