import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { pool } from '../db';
import { config } from '../config';
import { AuthUser } from '../types';
import { writeSystemLog } from '../services/system-log.service';

const router = Router();

function createToken(user: AuthUser): string {
  const options: SignOptions = { expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'] };
  return jwt.sign(user, config.jwtSecret, options);
}

router.post('/register', async (req, res, next) => {
  try {
    const { email, name, password } = req.body as { email?: string; name?: string; password?: string };

    if (!email || !name || !password || password.length < 6) {
      res.status(400).json({ message: 'Укажите имя, email и пароль не короче 6 символов' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3) RETURNING id, email, name',
      [email.toLowerCase(), name, passwordHash]
    );

    const user = result.rows[0] as AuthUser;
    await writeSystemLog({
      userId: user.id,
      action: 'user_registered',
      message: `Зарегистрирован пользователь ${user.email}`,
      details: { email: user.email, name: user.name },
      ipAddress: req.ip
    });

    res.status(201).json({ user, token: createToken(user) });
  } catch (error: any) {
    if (error?.code === '23505') {
      res.status(409).json({ message: 'Пользователь с таким email уже существует' });
      return;
    }

    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };

    if (!email || !password) {
      res.status(400).json({ message: 'Укажите email и пароль' });
      return;
    }

    const result = await pool.query('SELECT id, email, name, password_hash FROM users WHERE email = $1', [
      email.toLowerCase()
    ]);
    const row = result.rows[0];

    if (!row || !(await bcrypt.compare(password, row.password_hash))) {
      await writeSystemLog({
        level: 'warn',
        action: 'login_failed',
        message: `Неудачная попытка входа для ${email}`,
        details: { email },
        ipAddress: req.ip
      });

      res.status(401).json({ message: 'Неверный email или пароль' });
      return;
    }

    const user: AuthUser = { id: row.id, email: row.email, name: row.name };
    await writeSystemLog({
      userId: user.id,
      action: 'user_logged_in',
      message: `Пользователь ${user.email} вошел в систему`,
      details: { email: user.email },
      ipAddress: req.ip
    });

    res.json({ user, token: createToken(user) });
  } catch (error) {
    next(error);
  }
});

export default router;
