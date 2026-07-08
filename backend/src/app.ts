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
    }).catch((logError) => console.error('Failed to write system log', logError));

    res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  });

  return app;
}
