/**
 * src/config/db.js
 *
 * WHY: Separating the database connection from server startup makes it
 * testable and keeps server.js clean.
 *
 * WINDOWS DNS FIX:
 *   Node.js on Windows uses the system DNS resolver which does NOT support
 *   SRV record lookups properly — causing "querySrv ECONNREFUSED" with
 *   MongoDB Atlas's mongodb+srv:// scheme.
 *   Fix: point Node's DNS to Google's public resolver (8.8.8.8) before
 *   calling mongoose.connect(). This only affects this process.
 */
const dns      = require('dns');
const mongoose = require('mongoose');

// Override DNS so SRV lookups work (Windows system DNS blocks them)
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS:         15000,
      socketTimeoutMS:          45000,
    });

    const host = conn.connection.host;
    const isAtlas = uri && (uri.includes('mongodb.net') || uri.includes('+srv'));
    console.log(`✅ MongoDB connected: ${host}`);
    if (isAtlas) console.log('☁️  Using MongoDB Atlas (cloud)');

  } catch (err) {
    console.error(`❌ MongoDB connection failed: ${err.message}`);
    if (err.message.includes('querySrv') || err.message.includes('ENOTFOUND')) {
      console.error('   → Check Network Access in MongoDB Atlas and whitelist your IP');
    }
    process.exit(1);
  }
};

module.exports = connectDB;
