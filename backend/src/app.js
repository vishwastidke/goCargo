import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { errorHandler } from './middlewares/errorHandler.middleware.js';
import { ensureRunningSoon } from './jobs/lifecycle.js';

import healthcheckRouter from './routes/healthcheck.routes.js';
import authRouter from './routes/auth.routes.js';
import profileRouter from './routes/profile.routes.js';
import containerRouter from './routes/container.routes.js';
import terminalRouter from './routes/terminal.routes.js';
import bookingRouter from './routes/booking.routes.js';
import adminRouter from './routes/admin.routes.js';
import chatRouter from './routes/chat.routes.js';
import earningsRouter from './routes/earnings.routes.js';
import demoRoutes from './routes/demo.routes.js';
import { DEMO } from './demo/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';
const clientDist = path.resolve(__dirname, '../../frontend/dist');

const app = express();

app.set('trust proxy', 1);

// basic configuration
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));
app.use(cookieParser());

// CORS only matters in development (production is one address)
if (!isProd) {
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
}

app.use('/api/v1/healthcheck', healthcheckRouter);

// Wake the background work (Redis queue, worker) on every other API call
app.use('/api/v1', async (req, res, next) => {
  await ensureRunningSoon(); // never throws, waits at most 15 seconds
  next();
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/profile', profileRouter);
app.use('/api/v1/container', containerRouter);
app.use('/api/v1/terminal', terminalRouter);
app.use('/api/v1/booking', bookingRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/chat', chatRouter);
app.use('/api/v1/earnings', earningsRouter);
if (DEMO.enabled) app.use('/api/v1/demo', demoRoutes);

if (isProd) {
  app.use(
    '/assets',
    express.static(path.join(clientDist, 'assets'), { maxAge: '1y', immutable: true }),
  );
  app.use(express.static(clientDist, { index: false }));

  // Any other page address: send the app and let React Router decide
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('API is running');
  });
}

app.use(errorHandler);

export default app;
