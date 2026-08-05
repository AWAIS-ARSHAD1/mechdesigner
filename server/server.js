/**
 * server.js — MechDesigner Express Server
 * ════════════════════════════════════════
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import setupCalculateRoutes from './routes/calculate.js';
import setupGeminiRoutes from './routes/gemini.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env from project root
dotenv.config({ path: path.join(__dirname, '../.env') });

// Global crash handlers
process.on('uncaughtException', (err) => {
  console.error('CRITICAL: Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('CRITICAL: Unhandled Promise Rejection at:', promise, 'reason:', reason);
});

const app = express();
const PORT = process.env.PORT || 3001;
const isProduction = process.env.NODE_ENV === 'production';

// ─── CORS ────────────────────────────────────────────────────────
// In development: allow all localhost origins via regex.
// In production: only explicitly listed origins.
const allowedOrigins = [];
if (process.env.FRONTEND_URL) {
  allowedOrigins.push(process.env.FRONTEND_URL.replace(/\/$/, ''));
}

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (e.g., curl, server-to-server)
    if (!origin) return callback(null, true);

    const normalizedOrigin = origin.replace(/\/$/, '');

    // In non-production: allow any localhost port
    if (!isProduction && /^https?:\/\/localhost(:\d+)?$/.test(normalizedOrigin)) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    return callback(new Error('Not allowed by CORS'));
  },
}));

// Body parser
app.use(express.json({ limit: '10mb' }));

// ─── Routes ──────────────────────────────────────────────────────
const router = express.Router();
setupCalculateRoutes(router);
setupGeminiRoutes(router);
app.use('/api', router);

// ─── Error handling ──────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error(err.stack || err);
  if (err.status === 429 || err.name === 'RateLimitError') {
    return res.status(429).json({ status: 429, message: err.message });
  }
  res.status(err.status || 500).json({ error: err.message || 'Something went wrong on the server!' });
});

// ─── Start ───────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`MechDesigner server running on port ${PORT}`);
});
