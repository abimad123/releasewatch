// Test setup: start/stop in-memory MongoDB for integration tests.
// mongodb-memory-server downloads a real mongod binary on first run.
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDb, disconnectDb } from '../src/config/db.js';

let mongod;

export async function setupDb() {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await connectDb(uri);
  return uri;
}

export async function teardownDb() {
  try {
    await disconnectDb();
  } catch (err) {
    // ignore
  }
  try {
    await mongod.stop();
  } catch (err) {
    // ignore
  }
}

export { mongod };
