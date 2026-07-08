# Приложение А. Листинг основных фрагментов программы

В приложении приведены основные фрагменты программного кода, демонстрирующие реализацию клиент-серверной информационной системы для оформления и хранения библиографических ссылок.

## Листинг А.1 - Конфигурация контейнерного запуска приложения

```yaml
services:
  postgres:
    image: postgres:16
    container_name: practice-bibliography-system-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: practice_bibliography_system
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports:
      - "5433:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d practice_bibliography_system"]
      interval: 5s
      timeout: 5s
      retries: 10

  backend:
    build:
      context: .
      dockerfile: Dockerfile.backend
    container_name: practice-bibliography-system-backend
    restart: unless-stopped
    environment:
      PORT: 3000
      DATABASE_URL: postgres://postgres:postgres@postgres:5432/practice_bibliography_system
      JWT_SECRET: practice_bibliography_system_secret
      JWT_EXPIRES_IN: 7d
      CORS_ORIGIN: http://localhost:4200,http://127.0.0.1:4200
    ports:
      - "3000:3000"
    depends_on:
      postgres:
        condition: service_healthy

  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    container_name: practice-bibliography-system-frontend
    restart: unless-stopped
    ports:
      - "4200:80"
    depends_on:
      - backend

  grafana:
    image: grafana/grafana:11.5.2
    container_name: practice-bibliography-system-grafana
    restart: unless-stopped
    environment:
      GF_SECURITY_ADMIN_USER: admin
      GF_SECURITY_ADMIN_PASSWORD: admin
      GF_USERS_ALLOW_SIGN_UP: "false"
    ports:
      - "3001:3000"
    volumes:
      - grafana_data:/var/lib/grafana
      - ./grafana/provisioning:/etc/grafana/provisioning
    depends_on:
      postgres:
        condition: service_healthy

volumes:
  postgres_data:
  grafana_data:
```

## Листинг А.2 - Запуск серверной части приложения

```typescript
import { createApp } from './app';
import { config } from './config';
import { runMigrations } from './db';

async function bootstrap() {
  await runMigrations();

  createApp().listen(config.port, () => {
    console.log(`Practice Bibliography System API started on http://localhost:${config.port}`);
  });
}

bootstrap().catch((error) => {
  console.error('Backend startup failed:', error);
  process.exit(1);
});
```

## Листинг А.3 - Создание Express-приложения и подключение API-маршрутов

```typescript
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes';
import referenceRoutes from './routes/reference.routes';
import adminRoutes from './routes/admin.routes';
import { config } from './config';
import { AuthRequest } from './types';
import { writeSystemLog } from './services/system-log.service';

export function createApp() {
  const app = express();

  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'practice-bibliography-system-api' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/references', referenceRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((error: Error, req: Request, res: Response, _next: NextFunction) => {
    console.error(error);
    const authReq = req as AuthRequest;

    void writeSystemLog({
      userId: authReq.user?.id || null,
      level: 'error',
      action: 'server_error',
      message: error.message,
      details: {
        path: req.path,
        method: req.method
      },
      ipAddress: req.ip
    });

    res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  });

  return app;
}
```

## Листинг А.4 - Регистрация и авторизация пользователя

```typescript
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { pool } from '../db';
import { config } from '../config';
import { AuthUser } from '../types';
import { writeSystemLog } from '../services/system-log.service';

const router = Router();

function createToken(user: AuthUser): string {
  const options: SignOptions = {
    expiresIn: config.jwtExpiresIn as SignOptions['expiresIn']
  };

  return jwt.sign(user, config.jwtSecret, options);
}

router.post('/register', async (req, res, next) => {
  try {
    const { email, name, password } = req.body;

    if (!email || !name || !password || password.length < 6) {
      res.status(400).json({ message: 'Укажите имя, email и пароль' });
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
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query(
      'SELECT id, email, name, password_hash FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    const row = result.rows[0];

    if (!row || !(await bcrypt.compare(password, row.password_hash))) {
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
```

## Листинг А.5 - Получение и создание библиографических записей

```typescript
import { Router } from 'express';
import { pool } from '../db';
import { requireAuth } from '../middleware/auth';
import { AuthRequest } from '../types';
import { writeSystemLog } from '../services/system-log.service';

const router = Router();

router.use(requireAuth);

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const q = String(req.query['q'] || '').trim();
    const type = String(req.query['type'] || '').trim();
    const params: unknown[] = [userId];
    const where = ['user_id = $1'];

    if (q) {
      params.push(`%${q}%`);
      where.push(
        `(title ILIKE $${params.length} OR authors ILIKE $${params.length} OR formatted_text ILIKE $${params.length})`
      );
    }

    if (type) {
      params.push(type);
      where.push(`source_type = $${params.length}`);
    }

    const result = await pool.query(
      `SELECT id, source_type, standard, title, authors, publication_year, formatted_text, fields, created_at, updated_at
       FROM bibliographic_references
       WHERE ${where.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    );

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const { sourceType, standard, title, authors, publicationYear, formattedText, fields } = req.body;

    const result = await pool.query(
      `INSERT INTO bibliographic_references
       (user_id, source_type, standard, title, authors, publication_year, formatted_text, fields)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, source_type, standard, title, authors, publication_year, formatted_text, fields, created_at, updated_at`,
      [
        userId,
        sourceType,
        standard || 'GOST_7_0_5_2008',
        title,
        authors || null,
        publicationYear || null,
        formattedText,
        fields || {}
      ]
    );

    await writeSystemLog({
      userId,
      action: 'reference_created',
      message: `Создана библиографическая запись "${title}"`,
      details: {
        referenceId: result.rows[0].id,
        sourceType,
        standard: standard || 'GOST_7_0_5_2008'
      },
      ipAddress: req.ip
    });

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

export default router;
```

## Листинг А.6 - Структура базы данных PostgreSQL

```sql
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bibliographic_references (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_type VARCHAR(80) NOT NULL,
  standard VARCHAR(80) NOT NULL DEFAULT 'GOST_7_0_5_2008',
  title TEXT NOT NULL,
  authors TEXT,
  publication_year INTEGER,
  formatted_text TEXT NOT NULL,
  fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS system_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  level VARCHAR(20) NOT NULL DEFAULT 'info',
  action VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address VARCHAR(80),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_bibliographic_references_user_id
  ON bibliographic_references(user_id);

CREATE INDEX IF NOT EXISTS idx_system_logs_created_at
  ON system_logs(created_at DESC);

INSERT INTO users (email, name, password_hash)
VALUES ('admin@admin.com', 'admin', '$2b$10$TDrA7oLB/3ICVXcsf0oW.OhviAjpjcyvJzhOp12tqIuwWJvejee9e')
ON CONFLICT (email) DO NOTHING;
```

## Листинг А.7 - Angular-сервис авторизации

```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
}

interface AuthResponse {
  user: AuthUser;
  token: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = 'http://localhost:3000/api/auth';
  private readonly tokenKey = 'practice_bibliography_system_token';
  private readonly userKey = 'practice_bibliography_system_user';
  private readonly userSubject = new BehaviorSubject<AuthUser | null>(this.readUser());

  readonly user$ = this.userSubject.asObservable();

  constructor(private http: HttpClient) {}

  get token(): string | null {
    return this.isBrowser() ? localStorage.getItem(this.tokenKey) : null;
  }

  get currentUser(): AuthUser | null {
    return this.userSubject.value;
  }

  get isAdmin(): boolean {
    return this.currentUser?.email === 'admin@admin.com';
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/login`, { email, password })
      .pipe(tap((response) => this.saveSession(response)));
  }

  logout(): void {
    if (this.isBrowser()) {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.userKey);
    }

    this.userSubject.next(null);
  }

  private saveSession(response: AuthResponse): void {
    if (this.isBrowser()) {
      localStorage.setItem(this.tokenKey, response.token);
      localStorage.setItem(this.userKey, JSON.stringify(response.user));
    }

    this.userSubject.next(response.user);
  }

  private readUser(): AuthUser | null {
    if (!this.isBrowser()) {
      return null;
    }

    const raw = localStorage.getItem(this.userKey);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  }

  private isBrowser(): boolean {
    return typeof localStorage !== 'undefined';
  }
}
```

## Листинг А.8 - Angular-сервис работы с библиографическими записями

```typescript
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

export interface BibliographicReference {
  id: number;
  source_type: string;
  standard: string;
  title: string;
  authors: string | null;
  publication_year: number | null;
  formatted_text: string;
  fields: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CreateReferencePayload {
  sourceType: string;
  standard: string;
  title: string;
  authors?: string | null;
  publicationYear?: number | null;
  formattedText: string;
  fields: Record<string, unknown>;
}

@Injectable({ providedIn: 'root' })
export class ReferenceService {
  private readonly apiUrl = 'http://localhost:3000/api/references';

  constructor(private http: HttpClient, private auth: AuthService) {}

  list(filters: { q?: string; type?: string } = {}): Observable<BibliographicReference[]> {
    let params = new HttpParams();

    if (filters.q) {
      params = params.set('q', filters.q);
    }

    if (filters.type) {
      params = params.set('type', filters.type);
    }

    return this.http.get<BibliographicReference[]>(this.apiUrl, {
      params,
      headers: this.authHeaders()
    });
  }

  create(payload: CreateReferencePayload): Observable<BibliographicReference> {
    return this.http.post<BibliographicReference>(this.apiUrl, payload, {
      headers: this.authHeaders()
    });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, {
      headers: this.authHeaders()
    });
  }

  private authHeaders(): HttpHeaders {
    const token = this.auth.token;
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
```

## Листинг А.9 - Функция форматирования библиографической ссылки

```typescript
export interface CitationField {
  name: string;
  type: string;
}

export function formatCitation(
  template: string,
  fields: CitationField[],
  values: Record<string, unknown>,
  formatDate: (value: string) => string = defaultDateFormatter
): string {
  let result = template;

  for (const field of fields) {
    const value = values[field.name];
    const formattedValue =
      field.type === 'date' && value ? formatDate(String(value)) : value || '';

    result = result.replace(`{${field.name}}`, String(formattedValue));
  }

  return result
    .replace(/\{[^}]+\}/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.:;])/g, '$1')
    .replace(/\.{2,}/g, '.')
    .trim();
}

function defaultDateFormatter(value: string): string {
  return new Date(value).toLocaleDateString('ru-RU');
}
```

## Листинг А.10 - Фрагмент API-тестов и формирования HTML-отчета

```javascript
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const API_URL = process.env.API_URL || 'http://localhost:3000/api';
const results = [];

async function runTest(name, fn) {
  const startedAt = Date.now();

  try {
    await fn();
    results.push({
      name,
      status: 'passed',
      durationMs: Date.now() - startedAt,
      message: 'Тест выполнен успешно'
    });
  } catch (error) {
    results.push({
      name,
      status: 'failed',
      durationMs: Date.now() - startedAt,
      message: error.message
    });
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const text = await response.text();
  const body = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${text}`);
  }

  return body;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function authHeaders(token) {
  return { Authorization: `Bearer ${token}` };
}

async function main() {
  let token = '';

  await runTest('Проверка работоспособности API', async () => {
    const body = await request('/health');
    assert(body.status === 'ok', 'API вернул некорректный статус');
  });

  await runTest('Авторизация администратора', async () => {
    const body = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@admin.com', password: 'admin' })
    });

    assert(body.token, 'Токен не получен');
    token = body.token;
  });

  await runTest('Получение системного журнала администратором', async () => {
    const body = await request('/admin/logs', {
      headers: authHeaders(token)
    });

    assert(Array.isArray(body), 'Ответ системного журнала не является массивом');
  });

  mkdirSync('reports', { recursive: true });
  writeFileSync(join('reports', 'api-test-results.json'), JSON.stringify(results, null, 2), 'utf8');
}

main();
```
