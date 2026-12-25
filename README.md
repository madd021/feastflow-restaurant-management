# Food Court & Canteen Order Management System (Full-Stack)

**Student Name:** PATEL MADHAV VAIBHAVKUMAR  
**Roll Number:** ADT26COMM0727  
**Academic Course:** MCA Semester I – Data Structure Using Python (26MCAC102)

---

## Overview

A modern, responsive, PostgreSQL-backed full-stack web application evolved from the original Python Tkinter Food Court & Canteen Order Management System. All 10 foundational Data Structures and Algorithms from the academic project are preserved in `backend/src/algorithms/` and exposed live in the Admin Dashboard's **DSA & Algorithms Lab**, backed by PostgreSQL as the permanent source of truth.

### Key Technology Stack
- **Frontend:** React 19, Vite, Tailwind CSS, Framer Motion, React Router, TanStack Query, Axios, Recharts, Lucide React, Socket.IO Client
- **Backend:** Node.js, Express.js, Socket.IO, JWT, bcryptjs, Zod, Helmet, Rate Limiting, Multer, PDFKit, Swagger/OpenAPI
- **Database:** PostgreSQL + Prisma ORM (11 relational tables, transactions, foreign keys, indexes, historical item snapshots)
- **Testing:** Jest + Supertest (Backend & API integration), Vitest + React Testing Library (Frontend)

---

## Project Structure

```
canteen-management-system/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # 11+ normalized PostgreSQL tables
│   │   ├── migrations/          # Prisma SQL migrations
│   │   └── seed.js              # Seed roles, stations, graph edges, 8 original dishes & demo orders
│   ├── scripts/
│   │   └── pg-local.js          # Local PostgreSQL runner (embedded-postgres)
│   ├── src/
│   │   ├── algorithms/          # LinkedList, Queue, PriorityQueue, Stack, BST, Graph, Search/Sort
│   │   ├── config/              # Env, Prisma client, Swagger OpenAPI spec
│   │   ├── controllers/         # Auth, Menu, Orders, Payments, Admin, Analytics, DSA
│   │   ├── middleware/          # JWT auth, RBAC authorize, Zod validate, Multer upload, error handler
│   │   ├── routes/              # Modular Express REST routes
│   │   ├── services/            # dsaService bridging PostgreSQL & custom Data Structures
│   │   ├── sockets/             # Real-time Socket.IO events
│   │   ├── utils/               # Error wrappers & PostgreSQL audit logging
│   │   ├── app.js
│   │   └── server.js
│   └── tests/                   # Jest + Supertest test suites
├── frontend/
│   ├── public/images/food/      # Local SVG dish illustrations
│   ├── src/
│   │   ├── components/          # UI primitives, ConfirmDialog, ReceiptModal
│   │   ├── context/             # AuthContext, CartContext, SocketContext, ThemeContext
│   │   ├── layouts/             # CustomerLayout & DashboardLayout
│   │   ├── pages/               # Customer Portal, Auth, Cashier POS, Kitchen KDS, Admin Dashboard
│   │   ├── routes/              # Role-protected routing
│   │   ├── services/            # Axios client & interceptors
│   │   └── utils/               # INR formatting, status/priority badges
│   └── tests/                   # Vitest + React Testing Library tests
└── docs/                        # API, Database Schema, DSA & Setup documentation
```

---

## Quick Start (Local Development)

### 1. Environment Configuration
Copy `.env.example` to `backend/.env` and configure variables (`DATABASE_URL`, `JWT_SECRET`, `ADMIN_PASSWORD`).

### 2. Start PostgreSQL & Migrate
If you have local PostgreSQL running on port `5432`, or using the built-in local PostgreSQL runner:
```bash
cd backend
npm install
npm run db:local        # Starts PostgreSQL on localhost:5432
npx prisma migrate deploy
npm run prisma:seed
```

### 3. Start Backend & Frontend
```bash
# Terminal 1 - Backend (http://localhost:5000, Swagger at /api-docs)
cd backend
npm run dev

# Terminal 2 - Frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

### 4. Run Automated Tests
```bash
# Backend Jest & Supertest suite
cd backend && npm test

# Frontend Vitest & React Testing Library suite
cd frontend && npm test
```
