import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
const app = express();

// basic configuration
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ encoded: true, limit: '16k' }));
app.use(express.static('public'));
app.use(cookieParser());

// cors configuration
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'https://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// import routes
import healthcheckRouter from './routes/healthcheck.routes.js';

app.use('/api/v1/healthcheck', healthcheckRouter);

app.get('/', (req, res) => {
  res.send('Hello world');
});

export default app;
