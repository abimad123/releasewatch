// Environment loading and validation.
// `loadEnv()` is strict (used by server.js to fail loudly on boot).
// `env` is a lenient snapshot safe to import from app.js and tests.
import dotenv from 'dotenv';

dotenv.config();

const REQUIRED = ['MONGODB_URI', 'JWT_SECRET'];

export function loadEnv() {
  const missing = REQUIRED.filter((k) => !process.env[k]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  return {
    port: Number(process.env.PORT || 5000),
    mongoUri: process.env.MONGODB_URI,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
    clientOrigin: process.env.CLIENT_ORIGIN || '*',
  };
}

// Lenient snapshot: no throw at import time, so tests can import the app freely.
const env = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  clientOrigin: process.env.CLIENT_ORIGIN || '*',
};

export default env;
