/**
 * src/sockets/incident.socket.js
 *
 * Emitter functions for incident-related real-time events.
 *
 * WHY separate from controllers?
 *   Controllers should not know about Socket.IO directly. This file is the
 *   single place where incident events are named and emitted.
 *   If we later switch from Socket.IO to SSE or another transport,
 *   only this file changes.
 *
 * EVENT NAMING CONVENTION: <resource>:<action>
 *   incident:created   — new incident reported
 *   incident:assigned  — admin assigns an engineer
 *   incident:updated   — status/data changed
 *   incident:resolved  — engineer marks resolved
 */
const { getIO } = require('./index');

const emitIncidentEvent = (event, incident) => {
  try {
    const io = getIO();
    io.emit(event, incident);
  } catch (err) {
    // Socket.IO not initialised (e.g., in tests) — log and continue
    console.warn(`[Socket] Could not emit ${event}:`, err.message);
  }
};

module.exports = { emitIncidentEvent };
