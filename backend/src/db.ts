import { Pool } from 'pg';
import { readFileSync } from 'fs';
import { join } from 'path';
import { config } from './config';

export const pool = new Pool({
  connectionString: config.databaseUrl
});

export async function runMigrations(): Promise<void> {
  const sql = readFileSync(join(process.cwd(), 'backend', 'migrations', '001_init.sql'), 'utf8');
  await pool.query(sql);
}
