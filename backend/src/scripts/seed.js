/**
 * src/scripts/seed.js
 *
 * DATABASE SEED SCRIPT
 *
 * Populates the database with realistic demo data for the Pune/Hinjewadi area.
 * ALL DATA IS FICTIONAL — for demonstration purposes only.
 *
 * Run with: npm run seed
 * Clears existing data before seeding — do NOT run in production.
 *
 * Demo accounts created:
 *   admin@roadwatch.dev     / Admin@1234
 *   engineer1@roadwatch.dev / Engineer@1234
 *   engineer2@roadwatch.dev / Engineer@1234
 *   inspector1@roadwatch.dev / Inspector@1234
 *   inspector2@roadwatch.dev / Inspector@1234
 *   viewer@roadwatch.dev    / Viewer@1234
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

// Fix Windows DNS so mongodb+srv:// SRV lookups work (same fix as db.js)
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

const mongoose    = require('mongoose');
const bcrypt      = require('bcryptjs');
const User        = require('../models/User');
const Road        = require('../models/Road');
const Incident    = require('../models/Incident');
const Inspection  = require('../models/Inspection');
const Maintenance = require('../models/Maintenance');

// ── Pune/Hinjewadi area coordinates ───────────────────────────────────────────
const ROADS_DATA = [
  { name: 'NH-48 (Pune-Mumbai Expressway)', location: 'Wakad - Baner Stretch', city: 'Pune', latitude: 18.5914, longitude: 73.7726, roadType: 'Expressway', condition: 'Good', status: 'Active' },
  { name: 'Hinjewadi IT Park Road', location: 'Phase 1 - Phase 3 Connector', city: 'Pune', latitude: 18.5904, longitude: 73.7399, roadType: 'City Road', condition: 'Poor', status: 'Active' },
  { name: 'Aundh-Baner Road', location: 'ITI Junction to Baner Road', city: 'Pune', latitude: 18.5590, longitude: 73.8077, roadType: 'City Road', condition: 'Fair', status: 'Active' },
  { name: 'Wakad-Pimple Saudagar Road', location: 'Wakad Bridge to Dange Chowk', city: 'Pune', latitude: 18.6050, longitude: 73.7660, roadType: 'City Road', condition: 'Critical', status: 'Under Maintenance' },
  { name: 'Katraj-Dehu Road Bypass', location: 'Katraj to Dehu Road', city: 'Pune', latitude: 18.4529, longitude: 73.8623, roadType: 'Highway', condition: 'Excellent', status: 'Active' },
  { name: 'Sinhagad Road', location: 'Navale Bridge to Sinhagad Fort Junction', city: 'Pune', latitude: 18.4568, longitude: 73.8160, roadType: 'Rural', condition: 'Fair', status: 'Active' },
  { name: 'Nagar Road (NH-60)', location: 'Viman Nagar to Wagholi', city: 'Pune', latitude: 18.5641, longitude: 73.9217, roadType: 'Highway', condition: 'Good', status: 'Active' },
  { name: 'Pashan-Sus Road', location: 'Pashan Circle to Sus Village', city: 'Pune', latitude: 18.5397, longitude: 73.7912, roadType: 'City Road', condition: 'Poor', status: 'Active' },
  { name: 'Mutha River Bridge (Deccan)', location: 'Deccan Gymkhana', city: 'Pune', latitude: 18.5178, longitude: 73.8478, roadType: 'Bridge', condition: 'Good', status: 'Active' },
  { name: 'Khadakwasla Dam Road', location: 'NIBM to Khadakwasla', city: 'Pune', latitude: 18.4265, longitude: 73.8019, roadType: 'Rural', condition: 'Fair', status: 'Active' },
  { name: 'Baner Road', location: 'Baner Gaon to Aundh', city: 'Pune', latitude: 18.5582, longitude: 73.7859, roadType: 'City Road', condition: 'Good', status: 'Active' },
  { name: 'Pimpri-Chinchwad Main Road', location: 'PCMC Office to Akurdi', city: 'Pimpri-Chinchwad', latitude: 18.6213, longitude: 73.8061, roadType: 'City Road', condition: 'Fair', status: 'Active' },
  { name: 'Chakan-Talegaon Road', location: 'Chakan Industrial Area', city: 'Pimpri-Chinchwad', latitude: 18.7639, longitude: 73.8673, roadType: 'Highway', condition: 'Poor', status: 'Active' },
  { name: 'Hinjewadi Phase 2 Internal Road', location: 'Rajiv Gandhi Infotech Park Phase 2', city: 'Pune', latitude: 18.5986, longitude: 73.7341, roadType: 'City Road', condition: 'Critical', status: 'Under Maintenance' },
  { name: 'Kothrud-Chandani Chowk Road', location: 'Kothrud to Chandani Chowk', city: 'Pune', latitude: 18.5054, longitude: 73.8126, roadType: 'City Road', condition: 'Good', status: 'Active' },
  { name: 'Alandi Road', location: 'Vishrantwadi to Alandi', city: 'Pune', latitude: 18.6342, longitude: 73.8973, roadType: 'Highway', condition: 'Fair', status: 'Active' },
  { name: 'Solapur Highway (NH-65)', location: 'Hadapsar to Saswad Junction', city: 'Pune', latitude: 18.5071, longitude: 73.9458, roadType: 'Highway', condition: 'Excellent', status: 'Active' },
  { name: 'Model Colony Road', location: 'Shivajinagar to Model Colony', city: 'Pune', latitude: 18.5296, longitude: 73.8454, roadType: 'City Road', condition: 'Good', status: 'Active' },
  { name: 'Sus-Pirangut Road', location: 'Sus Village to Pirangut', city: 'Pune', latitude: 18.5221, longitude: 73.7634, roadType: 'Rural', condition: 'Poor', status: 'Active' },
  { name: 'Katraj Tunnel Approach Road', location: 'Katraj Circle to Tunnel Entrance', city: 'Pune', latitude: 18.4421, longitude: 73.8720, roadType: 'Highway', condition: 'Excellent', status: 'Active' },
  { name: 'Dapodi-Kasarwadi Road', location: 'Dapodi Bridge to Kasarwadi', city: 'Pimpri-Chinchwad', latitude: 18.6037, longitude: 73.8384, roadType: 'City Road', condition: 'Critical', status: 'Under Maintenance' },
  { name: 'Kondhwa Road', location: 'Bibwewadi to Kondhwa', city: 'Pune', latitude: 18.4756, longitude: 73.8874, roadType: 'City Road', condition: 'Fair', status: 'Active' },
  { name: 'Viman Nagar Road', location: 'Viman Nagar Circle to Airport', city: 'Pune', latitude: 18.5679, longitude: 73.9071, roadType: 'City Road', condition: 'Good', status: 'Active' },
  { name: 'Dehu Road Cantonment Road', location: 'Dehu Road Military Area', city: 'Pune', latitude: 18.7081, longitude: 73.7589, roadType: 'City Road', condition: 'Good', status: 'Active' },
  { name: 'Talawade IT Park Road', location: 'Talawade to MIDC', city: 'Pimpri-Chinchwad', latitude: 18.6428, longitude: 73.7579, roadType: 'City Road', condition: 'Poor', status: 'Active' },
];

const INCIDENT_TYPES = ['Pothole', 'Crack', 'Flooding', 'Damaged Sign', 'Broken Streetlight', 'Road Debris', 'Other'];
const SEVERITIES     = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES       = ['Reported', 'Assigned', 'In Progress', 'Resolved', 'Closed'];
const CONDITIONS     = ['Excellent', 'Good', 'Fair', 'Poor', 'Critical'];

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // ── Clear existing data ─────────────────────────────────────────────────
    await Promise.all([
      User.deleteMany({}),
      Road.deleteMany({}),
      Incident.deleteMany({}),
      Inspection.deleteMany({}),
      Maintenance.deleteMany({}),
    ]);
    console.log('🗑️  Cleared existing data');

    // ── Create users ─────────────────────────────────────────────────────────
    // WHY insertMany instead of User.create?
    // User.create() triggers the pre-save hook which would bcrypt.hash() the
    // password AGAIN, producing a double-hash that can never be verified on login.
    // insertMany() bypasses Mongoose middleware — the hash goes in as-is.
    const hashPwd = (pwd) => bcrypt.hash(pwd, 12);

    const users = await User.insertMany([
      { name: 'Admin User',       email: 'admin@roadwatch.dev',       passwordHash: await hashPwd('Admin@1234'),      role: 'Admin',     isActive: true },
      { name: 'Rajesh Kumar',     email: 'engineer1@roadwatch.dev',   passwordHash: await hashPwd('Engineer@1234'),   role: 'Engineer',  isActive: true },
      { name: 'Priya Sharma',     email: 'engineer2@roadwatch.dev',   passwordHash: await hashPwd('Engineer@1234'),   role: 'Engineer',  isActive: true },
      { name: 'Amit Deshmukh',    email: 'inspector1@roadwatch.dev',  passwordHash: await hashPwd('Inspector@1234'),  role: 'Inspector', isActive: true },
      { name: 'Sneha Patil',      email: 'inspector2@roadwatch.dev',  passwordHash: await hashPwd('Inspector@1234'),  role: 'Inspector', isActive: true },
      { name: 'Viewer Account',   email: 'viewer@roadwatch.dev',      passwordHash: await hashPwd('Viewer@1234'),     role: 'Viewer',    isActive: true },
    ]);
    console.log(`👥 Created ${users.length} users`);

    const [admin, eng1, eng2, insp1, insp2] = users;
    const engineers  = [eng1, eng2];
    const inspectors = [insp1, insp2];

    // ── Create roads ─────────────────────────────────────────────────────────
    const roads = await Road.insertMany(
      ROADS_DATA.map((r) => ({
        ...r,
        lastInspectionDate: daysAgo(randInt(5, 90)),
      }))
    );
    console.log(`🛣️  Created ${roads.length} roads`);

    // ── Create incidents (50 total) ───────────────────────────────────────────
    const incidentDocs = [];
    for (let i = 0; i < 50; i++) {
      const road       = rand(roads);
      const inspector  = rand(inspectors);
      const status     = rand(STATUSES);
      const type       = rand(INCIDENT_TYPES);
      const severity   = rand(SEVERITIES);
      const createdAt  = daysAgo(randInt(1, 120));

      const assignedTo = ['Assigned', 'In Progress', 'Resolved', 'Closed'].includes(status)
        ? rand(engineers)._id
        : null;

      const statusHistory = [
        { status: 'Reported', changedBy: inspector._id, note: 'Incident reported during patrol', changedAt: createdAt },
      ];
      if (assignedTo) {
        statusHistory.push({
          status: 'Assigned', changedBy: admin._id, note: 'Assigned for investigation', changedAt: new Date(createdAt.getTime() + 3600000),
        });
      }
      if (['In Progress', 'Resolved', 'Closed'].includes(status)) {
        statusHistory.push({
          status: 'In Progress', changedBy: assignedTo, note: 'Work commenced', changedAt: new Date(createdAt.getTime() + 7200000),
        });
      }
      if (['Resolved', 'Closed'].includes(status)) {
        statusHistory.push({
          status: 'Resolved', changedBy: assignedTo, note: 'Issue resolved', changedAt: new Date(createdAt.getTime() + 86400000),
        });
      }
      if (status === 'Closed') {
        statusHistory.push({
          status: 'Closed', changedBy: admin._id, note: 'Verified and closed', changedAt: new Date(createdAt.getTime() + 172800000),
        });
      }

      incidentDocs.push({
        roadId: road._id,
        reportedBy: inspector._id,
        assignedTo,
        type,
        severity,
        description: `[DEMO] ${type} detected on ${road.name}. Requires immediate attention. Severity: ${severity}. Observed during routine patrol inspection.`,
        latitude:  road.latitude  + (Math.random() - 0.5) * 0.01,
        longitude: road.longitude + (Math.random() - 0.5) * 0.01,
        status,
        statusHistory,
        createdAt,
        updatedAt: createdAt,
      });
    }
    const incidents = await Incident.insertMany(incidentDocs);
    console.log(`🚨 Created ${incidents.length} incidents`);

    // Update road active incident counts
    for (const road of roads) {
      const activeCount = incidents.filter(
        (inc) => inc.roadId.toString() === road._id.toString() &&
          !['Resolved', 'Closed'].includes(inc.status)
      ).length;
      await Road.findByIdAndUpdate(road._id, { activeIncidentCount: activeCount });
    }

    // ── Create inspections (30 total) ─────────────────────────────────────────
    const inspectionDocs = [];
    for (let i = 0; i < 30; i++) {
      const road      = rand(roads);
      const inspector = rand(inspectors);
      const date      = daysAgo(randInt(1, 180));
      inspectionDocs.push({
        roadId:         road._id,
        inspectorId:    inspector._id,
        condition:      rand(CONDITIONS),
        notes:          `[DEMO] Routine inspection of ${road.name}. Road surface evaluated. Minor wear observed in lane markings. Drainage adequate.`,
        inspectionDate: date,
        images:         [],
        createdAt:      date,
      });
    }
    await Inspection.insertMany(inspectionDocs);
    console.log(`🔍 Created 30 inspections`);

    // ── Create maintenance records (20 total) ─────────────────────────────────
    const resolvedIncidents = incidents.filter((i) => ['In Progress', 'Resolved', 'Closed'].includes(i.status));
    const maintenanceDocs   = [];
    for (let i = 0; i < Math.min(20, resolvedIncidents.length); i++) {
      const incident  = resolvedIncidents[i];
      const engineer  = rand(engineers);
      const startDate = new Date(incident.createdAt.getTime() + 86400000);
      const isComplete = ['Resolved', 'Closed'].includes(incident.status);
      maintenanceDocs.push({
        incidentId:       incident._id,
        assignedEngineer: engineer._id,
        status:           isComplete ? 'Completed' : 'Active',
        actionTaken:      `[DEMO] Repair works carried out for ${incident.type}. Bituminous patch applied. Road surface levelled. Safety cones deployed during repair.`,
        startDate,
        completionDate:   isComplete ? new Date(startDate.getTime() + randInt(1, 5) * 86400000) : null,
        cost:             randInt(5000, 250000),
        notes:            '[DEMO] Standard repair protocol followed. Site cleared post-completion.',
      });
    }
    await Maintenance.insertMany(maintenanceDocs);
    console.log(`🔧 Created ${maintenanceDocs.length} maintenance records`);

    console.log('\n✅ Seed complete!\n');
    console.log('Demo accounts:');
    console.log('  admin@roadwatch.dev      / Admin@1234       (Admin)');
    console.log('  engineer1@roadwatch.dev  / Engineer@1234    (Engineer)');
    console.log('  engineer2@roadwatch.dev  / Engineer@1234    (Engineer)');
    console.log('  inspector1@roadwatch.dev / Inspector@1234   (Inspector)');
    console.log('  inspector2@roadwatch.dev / Inspector@1234   (Inspector)');
    console.log('  viewer@roadwatch.dev     / Viewer@1234      (Viewer)\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seed();
