/**
 * src/sockets/index.js
 *
 * WEBSOCKETS vs HTTP — Key Distinction:
 *   HTTP:      Request → Response. Connection closes after each exchange.
 *   WebSocket: Persistent bidirectional connection. Server can PUSH data to clients.
 *
 * WHY Socket.IO over raw WebSockets?
 *   - Automatic fallback to long-polling if WS is blocked by a proxy/firewall
 *   - Built-in room support (broadcast to specific users/groups)
 *   - Event-based API instead of raw message strings
 *   - Auto-reconnection logic built in
 *
 * HOW IT WORKS IN ROADWATCH:
 *   1. Browser connects to ws://localhost:5000 on page load (via useSocket hook)
 *   2. When an incident is created/updated, the controller calls emitIncidentEvent()
 *   3. emitIncidentEvent() calls io.emit() → pushes to ALL connected clients
 *   4. The frontend's useSocket hook listens for these events and updates React state
 *
 * The io instance is stored in a module-level variable so incident.socket.js
 * can import and use it without circular dependency issues.
 */
const { Server } = require('socket.io');

let io;

const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    socket.on('disconnect', (reason) => {
      console.log(`🔌 Socket disconnected: ${socket.id} — ${reason}`);
    });

    // Allow clients to join a personal room for targeted notifications (future feature)
    socket.on('join:user', (userId) => {
      socket.join(`user:${userId}`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket.IO not initialised. Call initSocket() first.');
  return io;
};

module.exports = { initSocket, getIO };
