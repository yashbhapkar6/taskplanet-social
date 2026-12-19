const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');

const app = express();

// Build allowed origins list from CLIENT_URL (supports comma-separated values)
const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const defaultDevOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
];

const allowedOrigins = new Set([...configuredOrigins, ...defaultDevOrigins]);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser tools (curl, Postman, Render health checks)
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.has(normalized) || allowedOrigins.has('*')) {
        return callback(null, true);
      }
      // Allow Vercel & Netlify preview deployments if configured with wildcard suffix
      const matchesPattern = [...allowedOrigins].some((pattern) => {
        if (!pattern.includes('*')) return false;
        const regex = new RegExp(
          `^${pattern.replace(/\./g, '\\.').replace(/\*/g, '.*')}$`
        );
        return regex.test(normalized);
      });
      if (matchesPattern) return callback(null, true);
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Support base64 image uploads cleanly while guarding payload size
app.use(express.json({ limit: '8mb' }));
app.use(express.urlencoded({ extended: true, limit: '8mb' }));

// Health check endpoint (useful for Render & uptime checks)
app.get('/api/health', (_req, res) => {
  const dbStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const dbStatus = dbStateMap[mongoose.connection.readyState] || 'unknown';
  res.status(200).json({
    status: 'ok',
    service: 'taskplanet-social-backend',
    database: dbStatus,
    collections: ['users', 'posts'],
    timestamp: new Date().toISOString(),
  });
});

app.get('/', (_req, res) => {
  res.status(200).json({
    message: 'TaskPlanet Social API is running.',
    health: '/api/health',
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global error handler
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      message: 'Image payload is too large. Please upload a smaller image.',
    });
  }
  if (err.message && err.message.startsWith('CORS blocked')) {
    return res.status(403).json({ message: err.message });
  }
  console.error('Unhandled server error:', err);
  return res.status(500).json({
    message: 'Internal server error. Please try again later.',
  });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`TaskPlanet Social API listening on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
