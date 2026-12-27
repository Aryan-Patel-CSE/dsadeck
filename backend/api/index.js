import 'dotenv/config';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

export default async function handler(req, res) {
  const path = (req.url || '').split('?')[0];

  // Never block CORS preflight or health checks on a MongoDB connection
  if (req.method !== 'OPTIONS' && path !== '/health') {
    await connectDB();
  }

  return app(req, res);
}
