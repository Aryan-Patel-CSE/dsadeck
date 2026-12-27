import dns from 'node:dns';
import mongoose from 'mongoose';

const globalForMongoose = globalThis;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (globalForMongoose._mongooseConnPromise) {
    return globalForMongoose._mongooseConnPromise;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  // Windows c-ares SRV lookup workaround for mongodb+srv://
  if (process.platform === 'win32' && uri.startsWith('mongodb+srv://')) {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch {
      // ignore if disallowed
    }
  }

  const promise = mongoose
    .connect(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    })
    .then((conn) => {
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    })
    .catch((error) => {
      globalForMongoose._mongooseConnPromise = null;
      console.error(`MongoDB connection error: ${error.message}`);
      if (/ETIMEDOUT|ECONNREFUSED|Server selection timed out/i.test(error.message)) {
        console.error(
          'Tip: Check MongoDB Atlas -> Network Access (add your current IP) or verify outbound TCP port 27017 is not blocked by your Wi-Fi/firewall.'
        );
      }
      if (process.env.VERCEL) {
        throw error;
      }
      process.exit(1);
    });

  globalForMongoose._mongooseConnPromise = promise;
  return promise;
};
