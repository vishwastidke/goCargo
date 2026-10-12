import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool);

export const checkDBConnection = async () => {
  try {
    await pool.query('SELECT 1');
    console.log('postgres connected');
  } catch (error) {
    console.log('postgres connection erro:', error);
    process.exit(1);
  }
};
