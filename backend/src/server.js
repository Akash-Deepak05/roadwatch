/**
 * src/server.js
 *
 * HTTP server entry point.
 * Responsibilities:
 *   1. Load environment variables
 *   2. Connect to MongoDB
 *   3. Create HTTP server from Express app
 *   4. Attach Socket.IO to the HTTP server
 *   5. Start listening
 *
 * WHY http.createServer(app) instead of app.listen()?
 *   Socket.IO needs the raw Node.js http.Server instance.
 *   app.listen() creates one internally but doesn't expose it.
 */
require('dotenv').config();
const http = require('http');
const app  = require('./app');
const connectDB  = require('./config/db');
const { initSocket } = require('./sockets');

const PORT = process.env.PORT || 5000;

const start = async () => {
  // Connect to MongoDB before accepting any requests
  await connectDB();

  const httpServer = http.createServer(app);

  // Attach Socket.IO — must happen before httpServer.listen()
  initSocket(httpServer);

  httpServer.listen(PORT, () => {
    console.log(`🚀 RoadWatch API running at http://localhost:${PORT}`);
    console.log(`📡 Socket.IO listening on ws://localhost:${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  });

  // Graceful shutdown — close DB connection on process termination
  const shutdown = async (signal) => {
    console.log(`\n${signal} received — shutting down gracefully...`);
    httpServer.close(() => {
      console.log('HTTP server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));
};

start();
