import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { errorHandler } from './middlewares/errorHandler.middleware.js';

const app = express();

// basic configuration
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ encoded: true, limit: '16k' }));
app.use(express.static('public'));
app.use(cookieParser());

// cors configuration
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// import routes
import healthcheckRouter from './routes/healthcheck.routes.js';
import authRouter from './routes/auth.routes.js';
import profileRouter from './routes/profile.routes.js';

app.use('/api/v1/healthcheck', healthcheckRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/profile', profileRouter);

app.get('/', (req, res) => {
  res.send('Hello world');
});

app.use(errorHandler);

export default app;
