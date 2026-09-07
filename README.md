# RoadWatch — Road Monitoring & Incident Management Platform

> A production-quality, portfolio-grade full-stack application demonstrating modern web engineering skills.

![RoadWatch Dashboard](docs/screenshot-placeholder.png)

---

## 🎯 Project Overview

RoadWatch is a web-based platform for monitoring road conditions and managing road-related incidents across a city. It enables:

- **Inspectors** to report and photograph road defects
- **Engineers** to manage assigned repair work
- **Administrators** to oversee the entire road network and analytics
- **Viewers** to access road condition dashboards

The system uses **real-time WebSocket updates**, **role-based access control**, **MongoDB aggregation analytics**, and an **AI classification service** for road-defect images.

> 📍 Demo data is seeded with fictional roads and incidents in the Pune/Hinjewadi area of India.

---

## ✨ Features

| Feature | Description |
|---|---|
| **Auth** | JWT in HTTP-only cookies, bcrypt password hashing, role-based access |
| **Roads** | CRUD, condition tracking, searchable/filterable list |
| **Incidents** | Full workflow (Reported → Assigned → In Progress → Resolved → Closed) |
| **Inspections** | Periodic road surveys with multi-image upload |
| **Maintenance** | Work order tracking with cost records |
| **Dashboard** | Analytics via MongoDB aggregation pipelines + Recharts |
| **Map** | react-leaflet with severity-colored markers, fetched from API |
| **Real-time** | Socket.IO broadcast on incident create/update/resolve |
| **AI** | Mock image classification service with documented real-model interface |
| **Docker** | Multi-stage Dockerfiles + docker-compose for local full-stack run |

---

## 🏗 Architecture

```mermaid
graph TB
    Browser["Browser\n(Next.js + React)"]
    API["Express.js REST API\n(Node.js :5000)"]
    WS["Socket.IO\n(embedded in API)"]
    DB["MongoDB\n(:27017)"]
    Storage["Storage Service\n(local disk / S3)"]
    AI["AI Service\n(mock / real model)"]

    Browser -- "REST /api/*" --> API
    Browser -- "ws://" --> WS
    API --> DB
    API --> Storage
    API --> AI
```

---

## 🛠 Tech Stack

**Frontend**: Next.js 15, React 18, Tailwind CSS, react-leaflet, Recharts, Socket.IO Client, Axios

**Backend**: Node.js, Express.js, Socket.IO, Mongoose, bcryptjs, jsonwebtoken, Multer, express-validator, Helmet

**Database**: MongoDB 7 with Mongoose ODM

**DevOps**: Docker, Docker Compose

**Testing**: Jest, Supertest (backend)

---

## 📁 Folder Structure

```
roadwatch/
├── backend/
│   └── src/
│       ├── config/         # DB connection
│       ├── controllers/    # Thin HTTP handlers
│       ├── middleware/     # auth, authorize, validate, upload, error
│       ├── models/         # Mongoose schemas (User, Road, Incident, Inspection, Maintenance)
│       ├── routes/         # Express routers
│       ├── services/       # Business logic
│       ├── sockets/        # Socket.IO events
│       ├── validators/     # express-validator chains
│       ├── utils/          # ApiError, ApiResponse, pagination
│       ├── scripts/        # seed.js
│       └── tests/          # Jest + Supertest
├── frontend/
│   ├── app/                # Next.js App Router pages
│   ├── components/         # Reusable UI components
│   ├── hooks/              # useAuth, useSocket
│   ├── services/           # Axios API calls
│   └── lib/                # constants, utils
└── docker-compose.yml
```

---

## 🗄 Database Design

### User
`name · email (unique) · passwordHash · role · isActive · timestamps`

### Road
`name · location · city · latitude · longitude · condition · roadType · status · lastInspectionDate · activeIncidentCount · timestamps`

### Incident
`roadId · reportedBy · assignedTo · type · severity · description · lat/lng · imageUrl · status · statusHistory[] · aiClassification · timestamps`

### Inspection
`roadId · inspectorId · condition · notes · inspectionDate · images[] · timestamps`

### Maintenance
`incidentId · assignedEngineer · status · actionTaken · startDate · completionDate · cost · notes · timestamps`

---

## 🔌 API Documentation

Base URL: `http://localhost:5000/api`

All authenticated routes require the JWT cookie (set on login) or `Authorization: Bearer <token>` header.

### Auth
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register user |
| POST | `/auth/login` | Public | Login |
| POST | `/auth/logout` | Public | Clear cookie |
| GET | `/auth/me` | ✓ | Current user |

### Roads
| Method | Endpoint | Auth | Roles |
|---|---|---|---|
| GET | `/roads` | ✓ | All |
| GET | `/roads/:id` | ✓ | All |
| POST | `/roads` | ✓ | Admin |
| PUT | `/roads/:id` | ✓ | Admin |
| DELETE | `/roads/:id` | ✓ | Admin |

**Query params**: `search`, `condition`, `status`, `roadType`, `city`, `page`, `limit`, `sortBy`, `order`

### Incidents
| Method | Endpoint | Auth | Roles |
|---|---|---|---|
| GET | `/incidents` | ✓ | All (filtered by role) |
| GET | `/incidents/:id` | ✓ | All |
| POST | `/incidents` | ✓ | Admin, Engineer, Inspector |
| PUT | `/incidents/:id` | ✓ | Admin, Engineer, Inspector |
| DELETE | `/incidents/:id` | ✓ | Admin |

**Query params**: `type`, `severity`, `status`, `roadId`, `from`, `to`, `search`, `page`, `limit`

### Inspections
`GET/POST /inspections` · `GET/PUT /inspections/:id`

### Maintenance
`GET/POST /maintenance` · `GET/PUT /maintenance/:id`

### Dashboard
`GET /dashboard/statistics` — Returns aggregated analytics

### Users (Admin only)
`GET /users` · `GET /users/:id` · `PUT /users/:id` · `PATCH /users/:id/deactivate`

### Response Envelope
```json
{
  "success": true,
  "message": "Incidents retrieved",
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

---

## 🔐 Authentication Architecture

1. Client POSTs credentials to `/api/auth/login`
2. Server validates, signs a JWT (`{ userId, role }`, 7-day expiry)
3. JWT stored in **HTTP-only cookie** (invisible to JavaScript — XSS-safe)
4. Every subsequent request sends the cookie automatically
5. `verifyToken` middleware decodes JWT, re-fetches user from DB
6. `authorize(...roles)` middleware checks role against allowed list

**Why HTTP-only cookie over localStorage?**
localStorage is readable by any JavaScript — a XSS attack can steal the token. HTTP-only cookies cannot be read by JS.

---

## ⚡ WebSocket Architecture

```
Browser                    Server
  |                          |
  |-- ws connect ----------> |  io.on('connection')
  |                          |
  [Inspector creates incident]
  |                          |
  |                          |-- io.emit('incident:created', incident)
  |<-- incident:created ---- |
  |                          |
  [Dashboard updates stats]  |
```

**Events**:
- `incident:created` — new incident reported
- `incident:assigned` — admin assigns engineer
- `incident:updated` — status changed
- `incident:resolved` — engineer resolves

---

## 🚀 Local Setup (Without Docker)

### Prerequisites
- Node.js 18+
- MongoDB 7 (local) or MongoDB Atlas connection string

### Backend
```bash
cd backend
cp .env.example .env          # edit MongoDB URI and JWT secret
npm install
npm run seed                  # populate demo data
npm run dev                   # starts on :5000
```

### Frontend
```bash
cd frontend
cp .env.example .env.local    # NEXT_PUBLIC_API_URL=http://localhost:5000/api
npm install
npm run dev                   # starts on :3000
```

---

## 🐳 Docker Setup

```bash
# Start everything (MongoDB + Backend + Frontend)
docker compose up --build

# In another terminal, seed demo data
docker compose exec backend npm run seed

# Stop
docker compose down
```

Access: http://localhost:3000

---

## 🔑 Environment Variables

### Backend `.env`
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/roadwatch
JWT_SECRET=your_strong_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
NODE_ENV=development

# Production only
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET=roadwatch-uploads
```

### Frontend `.env.local`
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

---

## 👤 Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@roadwatch.dev | Admin@1234 |
| Engineer | engineer1@roadwatch.dev | Engineer@1234 |
| Engineer | engineer2@roadwatch.dev | Engineer@1234 |
| Inspector | inspector1@roadwatch.dev | Inspector@1234 |
| Inspector | inspector2@roadwatch.dev | Inspector@1234 |
| Viewer | viewer@roadwatch.dev | Viewer@1234 |

> All data is fictional demo data for portfolio demonstration.

---

## ☁️ AWS Deployment Architecture

```
                    ┌─────────────────────────────────────────┐
  Users             │  AWS                                     │
    │               │                                          │
    ├─> CloudFront  │  ┌─────────────┐    ┌──────────────────┐│
    │   (CDN)       │  │  EC2 t3.small│   │  MongoDB Atlas   ││
    │               │  │  (backend)   │──>│  (M0 free tier)  ││
    └─> Vercel/S3   │  │  Node.js     │   └──────────────────┘│
        (frontend)  │  │  Express.js  │                        │
                    │  │  Socket.IO   │   ┌──────────────────┐│
                    │  │              │──>│  S3 Bucket       ││
                    │  └─────────────┘   │  (image uploads) ││
                    │                    └──────────────────┘│
                    └─────────────────────────────────────────┘
```

**Steps to deploy**:
1. Frontend → Deploy `frontend/` to Vercel (auto-detects Next.js)
2. Backend → Deploy to EC2: `docker compose up -d backend`
3. Database → Use MongoDB Atlas (free M0 tier)
4. Images → Enable S3 in `storage.service.js` (uncomment the S3 block)

---

## 🧪 Testing

```bash
cd backend
npm test              # runs all 3 test suites (Jest + Supertest)
```

Test coverage:
- `auth.test.js` — register, login, /me, duplicate detection, validation
- `roads.test.js` — CRUD, role authorization, coordinate validation
- `incidents.test.js` — creation, role guards, status transition enforcement

---

## 🔮 Future Improvements

- [ ] Swagger/OpenAPI documentation
- [ ] Email notifications (Nodemailer/SendGrid) on incident assignment
- [ ] Real ML model for image classification (Roboflow or custom TF.js)
- [ ] Geospatial queries with MongoDB 2dsphere index
- [ ] Mobile app (React Native) for field inspectors
- [ ] Audit log for all Admin actions
- [ ] Export reports as PDF/CSV
- [ ] Multi-tenant support (different cities/municipalities)

---

## 📄 License

MIT — built for educational and portfolio purposes.
