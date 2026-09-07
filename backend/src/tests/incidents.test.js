const request   = require('supertest');
const app       = require('../app');
const User      = require('../models/User');
const Road      = require('../models/Road');
const Incident  = require('../models/Incident');

// Global beforeAll/afterEach/afterAll handled by setup.js (mongodb-memory-server)

let adminCookie, inspectorCookie, engineerCookie;
let testRoadId;

beforeAll(async () => {
  // Register users
  for (const [email, pwd, role] of [
    ['admin-inc@test.dev', 'Admin@1234', 'Admin'],
    ['insp-inc@test.dev',  'Inspector@1234', 'Inspector'],
    ['eng-inc@test.dev',   'Engineer@1234', 'Engineer'],
  ]) {
    await request(app).post('/api/auth/register').send({ name: role, email, password: pwd, role });
  }

  const [ar, ir, er] = await Promise.all([
    request(app).post('/api/auth/login').send({ email: 'admin-inc@test.dev', password: 'Admin@1234' }),
    request(app).post('/api/auth/login').send({ email: 'insp-inc@test.dev',  password: 'Inspector@1234' }),
    request(app).post('/api/auth/login').send({ email: 'eng-inc@test.dev',   password: 'Engineer@1234' }),
  ]);

  adminCookie     = ar.headers['set-cookie'];
  inspectorCookie = ir.headers['set-cookie'];
  engineerCookie  = er.headers['set-cookie'];

  // Create a test road
  const roadRes = await request(app)
    .post('/api/roads')
    .set('Cookie', adminCookie)
    .send({ name: 'Incident Test Road', location: 'Pune', city: 'Pune', latitude: 18.52, longitude: 73.85, roadType: 'Highway' });

  testRoadId = roadRes.body.data._id;
});

afterEach(async () => {
  await Incident.deleteMany({});
});

const sampleIncident = () => ({
  roadId:      testRoadId,
  type:        'Pothole',
  severity:    'High',
  description: 'Large pothole causing vehicle damage on the road surface near junction.',
});

describe('POST /api/incidents', () => {
  it('Inspector should create an incident', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set('Cookie', inspectorCookie)
      .send(sampleIncident());

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('Reported');
    expect(res.body.data.type).toBe('Pothole');
  });

  it('Viewer should not create incidents', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Viewer', email: 'view-inc@test.dev', password: 'Viewer@1234', role: 'Viewer',
    });
    const vr = await request(app).post('/api/auth/login').send({ email: 'view-inc@test.dev', password: 'Viewer@1234' });
    const viewerCookie = vr.headers['set-cookie'];

    const res = await request(app)
      .post('/api/incidents')
      .set('Cookie', viewerCookie)
      .send(sampleIncident());

    expect(res.status).toBe(403);
  });
});

describe('PUT /api/incidents/:id (status transitions)', () => {
  it('Admin should assign an incident', async () => {
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Cookie', inspectorCookie)
      .send(sampleIncident());

    const incidentId = createRes.body.data._id;
    const engineerRes = await request(app).get('/api/auth/me').set('Cookie', engineerCookie);
    const engineerId  = engineerRes.body.data.user._id;

    const updateRes = await request(app)
      .put(`/api/incidents/${incidentId}`)
      .set('Cookie', adminCookie)
      .send({ status: 'Assigned', assignedTo: engineerId });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.status).toBe('Assigned');
  });

  it('should reject invalid status transition (Reported → Closed)', async () => {
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Cookie', inspectorCookie)
      .send(sampleIncident());

    const incidentId = createRes.body.data._id;

    const res = await request(app)
      .put(`/api/incidents/${incidentId}`)
      .set('Cookie', adminCookie)
      .send({ status: 'Closed' });

    expect(res.status).toBe(400);
  });
});
