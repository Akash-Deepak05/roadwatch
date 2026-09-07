/**
 * src/app.js
 *
 * Express application configuration.
 * WHY split app.js and server.js?
 *   - app.js exports the Express instance WITHOUT calling .listen()
 *   - Tests can import app.js and use supertest without binding to a port
 *   - server.js handles the HTTP server + Socket.IO
 */
require('dotenv').config();
const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const morgan      = require('morgan');
const cookieParser = require('cookie-parser');
const path        = require('path');

const errorMiddleware = require('./middleware/error.middleware');

// Routes
const authRoutes        = require('./routes/auth.routes');
const roadsRoutes       = require('./routes/roads.routes');
const incidentsRoutes   = require('./routes/incidents.routes');
const inspectionsRoutes = require('./routes/inspections.routes');
const maintenanceRoutes = require('./routes/maintenance.routes');
const dashboardRoutes   = require('./routes/dashboard.routes');
const usersRoutes       = require('./routes/users.routes');

const app = express();

// ── Security headers (helmet sets sensible HTTP security headers) ─────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow images from frontend
}));

// ── CORS ──────────────────────────────────────────────────────────────────────
// Only the configured CLIENT_URL is allowed — prevents requests from random origins
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true, // required to send/receive cookies cross-origin
}));

// ── Body parsing ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10kb' })); // limit body size to prevent DoS
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ── Request logging ───────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// ── Static files — serve uploaded images ─────────────────────────────────────
// URL: /uploads/incidents/<filename>  →  backend/src/uploads/incidents/<filename>
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Health check (useful for Docker/AWS health checks) ───────────────────────
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'RoadWatch API is running', timestamp: new Date() });
});

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/auth',        authRoutes);
app.use('/api/roads',       roadsRoutes);
app.use('/api/incidents',   incidentsRoutes);
app.use('/api/inspections', inspectionsRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/dashboard',   dashboardRoutes);
app.use('/api/users',       usersRoutes);

// ── 404 handler ───────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ── Centralized error handler (must be last, 4-argument signature) ────────────
app.use(errorMiddleware);

module.exports = app;
