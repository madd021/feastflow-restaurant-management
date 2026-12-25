# Setup & Deployment Guide

## Local Setup

### Prerequisites
- Node.js v20+ (tested on Node v24.21.0)
- PostgreSQL 14+ (or use the included `embedded-postgres` script `npm run db:local`)

### Backend Setup
1. Navigate to `backend/` and copy `.env.example` to `.env`:
   ```bash
   cd backend
   cp .env.example .env
   ```
2. Install packages and generate Prisma client:
   ```bash
   npm install
   npx prisma generate
   ```
3. Start PostgreSQL (`npm run db:local` if no global Postgres service is running), apply migrations, and seed:
   ```bash
   npm run db:local
   npx prisma migrate deploy
   npm run prisma:seed
   ```
4. Start the backend server:
   ```bash
   npm run dev
   ```
   API runs at `http://localhost:5000`, Swagger Docs at `http://localhost:5000/api-docs`.

### Frontend Setup
1. Navigate to `frontend/`:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   App runs at `http://localhost:5173`.

## Production Deployment

### Backend + PostgreSQL (Render / Railway)
1. Provision a managed PostgreSQL database and set `DATABASE_URL`.
2. Deploy `backend/` using `render.yaml` (`buildCommand: npm install && npx prisma generate && npx prisma migrate deploy`, `startCommand: npm start`).
3. Set `NODE_ENV=production`, a strong random `JWT_SECRET`, `FRONTEND_URL`, and `ADMIN_PASSWORD` in dashboard environment variables.
4. Run `npm run prisma:seed` once to initialize roles, stations, and admin user.

### Frontend (Vercel)
1. Import `frontend/` into Vercel (`vercel.json` handles SPA routing).
2. Set `VITE_API_URL=https://your-backend-domain.onrender.com/api` and `VITE_SOCKET_URL=https://your-backend-domain.onrender.com`.
3. Build command: `npm run build`, Output directory: `dist`.
