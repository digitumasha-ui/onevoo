import app from '../backend/server/server.js';
import { initializeDatabase } from '../backend/server/db.js';

let dbInitPromise = null;

function ensureDbInitialized() {
  if (!dbInitPromise) {
    dbInitPromise = initializeDatabase().catch((err) => {
      console.warn('⚠️ Vercel cold-start DB init warning:', err?.message || err);
    });
  }
  return dbInitPromise;
}

export default async function handler(req, res) {
  await ensureDbInitialized();
  return app(req, res);
}
