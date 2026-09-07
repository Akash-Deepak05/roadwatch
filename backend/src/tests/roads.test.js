const request  = require('supertest');
const app      = require('../app');
const User     = require('../models/User');
const Road     = require('../models/Road');

// Global beforeAll/afterEach/afterAll handled by setup.js (mongodb-memory-server)

let adminCookie;
let viewerCookie;

beforeAll(async () => {
  // Create an admin and a viewer for auth tests
  await request(app).post('/api/auth/register').send({
    name: 'Admin', email: 'admin-roads@test.dev', password: 'Admin@1234', role: 'Admin',
  });
  const adminRes = await request(app).post('/api/auth/login').send({
    email: 'admin-roads@test.dev', password: 'Admin@1234',
  });
  adminCookie = adminRes.headers['set-cookie'];

  await request(app).post('/api/auth/register').send({
    name: 'Viewer', email: 'viewer-roads@test.dev', password: 'Viewer@1234', role: 'Viewer',
  });
  const viewerRes = await request(app).post('/api/auth/login').send({
    email: 'viewer-roads@test.dev', password: 'Viewer@1234',
  });
  viewerCookie = viewerRes.headers['set-cookie'];
});

afterEach(async () => {
  await Road.deleteMany({});
});

const sampleRoad = {
  name: 'Test Road NH-1',
  location: 'Test Location',
  city: 'Pune',
  latitude: 18.5204,
  longitude: 73.8567,
  roadType: 'Highway',
  condition: 'Good',
};

describe('GET /api/roads', () => {
  it('should return empty list when no roads exist', async () => {
    const res = await request(app).get('/api/roads').set('Cookie', adminCookie);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(0);
  });

  it('should return 401 without authentication', async () => {
    const res = await request(app).get('/api/roads');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/roads', () => {
  it('Admin should create a road', async () => {
    const res = await request(app)
      .post('/api/roads')
      .set('Cookie', adminCookie)
      .send(sampleRoad);

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe(sampleRoad.name);
  });

  it('Viewer should not be able to create a road', async () => {
    const res = await request(app)
      .post('/api/roads')
      .set('Cookie', viewerCookie)
      .send(sampleRoad);

    expect(res.status).toBe(403);
  });

  it('should reject invalid coordinates', async () => {
    const res = await request(app)
      .post('/api/roads')
      .set('Cookie', adminCookie)
      .send({ ...sampleRoad, latitude: 999 });

    expect(res.status).toBe(422);
  });
});

describe('DELETE /api/roads/:id', () => {
  it('Admin should delete a road', async () => {
    const createRes = await request(app)
      .post('/api/roads')
      .set('Cookie', adminCookie)
      .send(sampleRoad);

    const roadId = createRes.body.data._id;
    const deleteRes = await request(app)
      .delete(`/api/roads/${roadId}`)
      .set('Cookie', adminCookie);

    expect(deleteRes.status).toBe(200);
  });
});
