import dotenv from 'dotenv';

dotenv.config({ path: 'backend/.env' });

export const config = {
  port: Number(process.env['PORT'] || 3000),
  databaseUrl: process.env['DATABASE_URL'] || 'postgres://postgres:postgres@localhost:5432/practice_bibliography_system',
  jwtSecret: process.env['JWT_SECRET'] || 'dev_practice_bibliography_system_secret',
  jwtExpiresIn: process.env['JWT_EXPIRES_IN'] || '7d',
  corsOrigin: (process.env['CORS_ORIGIN'] || 'http://localhost:4200,http://127.0.0.1:4200')
    .split(',')
    .map((origin) => origin.trim())
};
