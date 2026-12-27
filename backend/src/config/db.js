import dns from 'node:dns';
import mongoose from 'mongoose';

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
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

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 20000,
      connectTimeoutMS: 20000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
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
  }
};
