import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import caseRoutes from './routes/caseRoutes.js';
import lawyerRoutes from './routes/lawyerRoutes.js';
import caseRequestRoutes from './routes/caseRequestRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import masterRoutes from './routes/masterRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
  })
);
app.use(express.json({ limit: '2mb' }));

// Serve uploaded PDF court orders safely
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

app.get('/api/health', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  res.status(readyState === 1 ? 200 : 503).json({
    status: readyState === 1 ? 'ok' : 'degraded',
    database: states[readyState] || 'unknown',
    dbName: mongoose.connection.name || null,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/lawyers', lawyerRoutes);
app.use('/api/case-requests', caseRequestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/master', masterRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, _req, res, _next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Uploaded PDF exceeds the 10 MB maximum file size.' });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      message: `Duplicate value for ${field}. A record with this ${field} already exists.`,
    });
  }
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      message: details[0] || 'Validation failed',
      details,
    });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for ${err.path || 'parameter'}` });
  }

  const statusCode = err.statusCode || 500;
  console.error('API Error:', err);
  res.status(statusCode).json({
    message: err.message || 'Internal server error',
  });
});

async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`BSPHCL CCMS RBAC API server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start BSPHCL CCMS server:', error.message);
    process.exit(1);
  }
}

start();
