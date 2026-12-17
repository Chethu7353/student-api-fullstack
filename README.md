# Student API & React Portfolio (Full-Stack Project)

Built according to **BASDLI507 · Design and Implement a Backend Service / RESTful API Using AI-Powered Development Tools**.

## Folder Structure

```text
student-api-fullstack/
├── student-api/                # Express + Mongoose + JWT Backend (PORT 3001)
│   ├── server.js               # B1 Express server, /health, B6 security middleware (helmet, rate-limit, CORS)
│   ├── .env                    # Secrets & config
│   ├── models/
│   │   ├── Student.js          # B2 Mongoose Student model (collection: students)
│   │   └── User.js             # B5 Auth user model
│   ├── routes/
│   │   ├── studentRoutes.js    # B3 6 CRUD routes + B4 pagination, search & marks sort
│   │   └── authRoutes.js       # B5 register, login, refresh with bcrypt + JWT (7d expiry)
│   ├── middleware/
│   │   └── authMiddleware.js   # B5 Bearer JWT verification
│   ├── tests/
│   │   └── api.test.js         # Automated integration tests
│   └── package.json
└── react-portfolio/            # Phase 5 React Frontend (PORT 5173)
    ├── src/api/studentService.js
    └── src/components/
```

## Running the Project

### Option A: Single Command (Runs Backend + Frontend Together)
```bash
cd S:\Projects\student-api-fullstack
npm start
```

### Option B: Two Separate Terminals

#### 1. Start the Backend (`student-api`)
```bash
cd student-api
npm install
npm start
```
> Note: Connects to `MONGODB_URI` in `.env`, or automatically falls back to `mongodb-memory-server` if local MongoDB is not running (`USE_MEMORY_DB=auto`).

### 2. Run Backend Tests
```bash
cd student-api
npm test
```

### 3. Start the Frontend (`react-portfolio`)
```bash
cd react-portfolio
npm install
npm run dev
```

## API Endpoints

| Method | Endpoint | Purpose | Auth |
| --- | --- | --- | --- |
| `GET` | `/health` | Health check (`{ "status": "ok" }`) | Public |
| `GET` | `/api/students` | Paginated list (`?page=1&limit=10&search=...&sort=marks`) | Public |
| `GET` | `/api/students/:id` | Fetch single student | Public |
| `POST` | `/api/students` | Enroll student (`201 Created`) | Public |
| `PUT` | `/api/students/:id` | Full update | Bearer JWT |
| `PATCH` | `/api/students/:id` | Partial update | Bearer JWT |
| `DELETE` | `/api/students/:id` | Delete student (`204 No Content`) | Bearer JWT |
| `POST` | `/api/auth/register` | Register user (bcrypt + 7d JWT) | Public |
| `POST` | `/api/auth/login` | Login & receive access + refresh token | Public |
| `POST` | `/api/auth/refresh` | Refresh access token | Refresh token |
