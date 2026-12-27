import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import publicRoutes from '../backend/routes/publicRoutes.ts';
import adminRoutes from '../backend/routes/adminRoutes.ts';
import { initializeDatabase } from '../backend/services/repository.ts';
import { errorHandler } from '../backend/middleware/auth.ts';

const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    frameguard: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: true,
    credentials: false,
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

let dbInitPromise: Promise<string> | null = null;
app.use(async (_req, _res, next) => {
  try {
    if (!dbInitPromise) {
      dbInitPromise = initializeDatabase();
    }
    await dbInitPromise;
    next();
  } catch (err) {
    dbInitPromise = null;
    next(err);
  }
});

app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api/*', (_req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found' });
});

app.use(errorHandler);

export default app;
