import { pool } from '../db';

type LogLevel = 'info' | 'warn' | 'error';

interface SystemLogInput {
  userId?: number | null;
  level?: LogLevel;
  action: string;
  message: string;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
}

export async function writeSystemLog(input: SystemLogInput): Promise<void> {
  const level = input.level || 'info';
  const details = input.details || {};

  await pool.query(
    `INSERT INTO system_logs (user_id, level, action, message, details, ip_address)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [input.userId || null, level, input.action, input.message, details, input.ipAddress || null]
  );

  console.log(`[${level.toUpperCase()}] ${input.action}: ${input.message}`);
}
