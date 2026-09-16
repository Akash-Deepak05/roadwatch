/**
 * backend/src/tests/setup.js
 *
 * Global Jest test setup using mongodb-memory-server.
 *
 * WHY mongodb-memory-server?
 *   Tests should be isolated and not require an external database.
 *   mongodb-memory-server spins up a real MongoDB binary in memory — tests
 *   get a real MongoDB with no persistence and no external dependency.
 *
 * DESIGN DECISION — no global afterEach wipe:
 *   Individual test suites manage their own data cleanup via afterEach/afterAll.
 *   A global wipe here would delete Users between tests, invalidating cookies
 *   that were set up in a suite's beforeAll.
 */
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongod;

// Start in-memory MongoDB once before ALL test suites
beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  // Override MONGODB_URI so the app connects to the in-memory instance
  process.env.MONGODB_URI = uri;
  // Only connect if not already connected (jest --runInBand reuses process)
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(uri);
  }
});

// Stop server and disconnect after all test suites complete
afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
