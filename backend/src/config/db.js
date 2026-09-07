/**
 * src/config/db.js
 *
 * WHY: Separating the database connection from server startup makes it
 * testable (tests can call connectDB() independently) and keeps server.js clean.
 *
 * Mongoose wraps MongoDB's Node driver and provides:
 *  - Schema-based data modeling
 *  - Built-in type casting & validation
 *  - Query building API
 *  - Middleware hooks (pre/post save, etc.)
 */
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      // These options are the sensible defaults for production Mongoose 7+
      // serverSelectionTimeoutMS: how long the driver waits to find a server
      serverSelectionTimeoutMS: 5000,
    });

    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error(`❌ MongoDB connection failed: ${err.message}`);
    // Exit so Docker/process managers can restart the service
    process.exit(1);
  }
};

module.exports = connectDB;
