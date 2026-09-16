/**
 * src/config/db.js
 *
 * WHY: Separating the database connection from server startup makes it
 * testable (tests can call connectDB() independently) and keeps server.js clean.
 *
 * MongoDB Atlas note:
 *   The `mongodb+srv://` scheme uses DNS SRV records to discover cluster nodes.
 *   Some corporate/university networks block SRV DNS queries. If you see
 *   "querySrv ECONNREFUSED", the workaround is to increase serverSelectionTimeoutMS
 *   and let Mongoose retry — the port itself is open (27017).
 */
const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  const isAtlas = uri && uri.includes('mongodb+srv');

  try {
    const conn = await mongoose.connect(uri, {
      // Give Atlas SRV lookup extra time on slow DNS resolvers
      serverSelectionTimeoutMS: isAtlas ? 15000 : 5000,
      // Longer connect timeout for Atlas (cross-region latency)
      connectTimeoutMS: 15000,
      socketTimeoutMS:  45000,
    });

    const host = conn.connection.host;
    console.log(`✅ MongoDB connected: ${host}`);
    if (isAtlas) console.log('☁️  Using MongoDB Atlas (cloud)');
  } catch (err) {
    console.error(`❌ MongoDB connection failed: ${err.message}`);

    if (err.message.includes('querySrv') || err.message.includes('ECONNREFUSED')) {
      console.error('\n📋 Atlas troubleshooting checklist:');
      console.error('  1. Go to https://cloud.mongodb.com → Network Access → Add your current IP');
      console.error('  2. Make sure the cluster is not paused (free tier auto-pauses after 60 days)');
      console.error('  3. Verify username/password in the connection string');
      console.error('  4. Try: https://www.whatismyip.com/ to get your IP for the whitelist\n');
    }

    // Exit so Docker/process managers can restart the service
    process.exit(1);
  }
};

module.exports = connectDB;
