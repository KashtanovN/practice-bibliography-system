import { Router } from 'express';
import { pool } from '../db';
import { requireAdmin } from '../middleware/auth';

const router = Router();

router.use(requireAdmin);

router.get('/logs', async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
         system_logs.id,
         system_logs.user_id,
         users.email,
         users.name,
         system_logs.level,
         system_logs.action,
         system_logs.message,
         system_logs.details,
         system_logs.ip_address,
         system_logs.created_at
       FROM system_logs
       LEFT JOIN users ON users.id = system_logs.user_id
       ORDER BY system_logs.created_at DESC
       LIMIT 100`
    );

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

export default router;
