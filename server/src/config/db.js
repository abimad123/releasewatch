// MongoDB connection using Mongoose. Call connect once in server.js before starting Express.
import mongoose from 'mongoose';

export function connectDb(uri) {
  return mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
}

export function disconnectDb() {
  return mongoose.disconnect();
}

export function closeDb() {
  return mongoose.connection.close();
}
