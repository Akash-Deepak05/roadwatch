/**
 * backend/src/tests/setup.js
 *
 * Global Jest test setup using mongodb-memory-server.
 *
 * WHY mongodb-memory-server?
 *   Tests should be isolated, fast, and not require an external database.
 *   mongodb-memory-server spins up a real MongoDB binary in memory — tests
 *   get a real MongoDB but with no persistence and no external dependency.
 */
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongod;

// Start in-memory MongoDB before all tests
beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  // Override the env variable — our app reads MONGODB_URI
  process.env.MONGODB_URI = uri;
  await mongoose.connect(uri);
});

// Clean all collections after each test to prevent state leaking between tests
afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

// Stop server and disconnect after all tests
afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
