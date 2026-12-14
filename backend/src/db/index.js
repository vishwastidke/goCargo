import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.js';
import fs from 'node:fs';

const sqlFileLogger = {
  logQuery(query, params) {
    fs.appendFileSync('perf-queries.log', JSON.stringify({ query, params }) + '\n');
  },
};

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  min: 0,
  idleTimeoutMillis: 10_000, // close unused connections so Railway can sleep the app
  allowExitOnIdle: true,
});

pool.on('error', (err) => {
  console.error('[pg] idle client error:', err.message);
});

export const db = drizzle(pool, {
  schema,
  logger: process.env.LOG_SQL === '1' ? sqlFileLogger : false,
});

export const checkDBConnection = async ({ retries = 5, delayMs = 2000 } = {}) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await pool.query('SELECT 1');
      console.log('postgres connected');
      return;
    } catch (error) {
      console.error(`postgres connection failed (${attempt}/${retries}):`, error.message);
      if (attempt === retries) process.exit(1);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
};
