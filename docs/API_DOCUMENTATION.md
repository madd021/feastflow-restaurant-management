# REST API Documentation

Base URL: `/api`  
Interactive Swagger UI: `GET /api-docs`  
Authentication: Bearer JWT in `Authorization: Bearer <token>` header.

## 1. System Health
- `GET /api/health` — Checks Express server and PostgreSQL `SELECT 1` connectivity.

## 2. Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new `CUSTOMER` user.
- `POST /api/auth/login` — Authenticate user and issue JWT token.
- `POST /api/auth/logout` — Record logout audit event (requires auth).
- `GET /api/auth/me` — Fetch authenticated user profile.
- `PUT /api/auth/profile` — Update user name and phone.
- `POST /api/auth/change-password` — Change account password.
- `POST /api/auth/forgot-password` — Generate short-lived password reset token.
- `POST /api/auth/reset-password` — Verify token and reset password.

## 3. Food Menu (`/api/menu`)
- `GET /api/menu` — Query params: `search`, `category`, `station`, `available`, `vegetarian`, `featured`, `sort` (`foodCode_asc`, `price_asc`, `price_desc`, `name_asc`), `page`, `limit`.
- `GET /api/menu/categories` — List active food categories with item counts.
- `GET /api/menu/stations` — List food preparation stations.
- `GET /api/menu/:id` — Get single dish details.
- `POST /api/menu` *(ADMIN)* — Add dish (`multipart/form-data` image upload supported).
- `PUT /api/menu/:id` *(ADMIN)* — Update dish details, price, availability, or image.
- `DELETE /api/menu/:id` *(ADMIN)* — Delete dish (historical order snapshots preserved).

## 4. Orders (`/api/orders`)
- `POST /api/orders` *(CUSTOMER, CASHIER, ADMIN)* — Transactional order creation with server-side INR price & GST calculation, idempotency guard, payment record creation, and Socket.IO broadcast.
- `GET /api/orders` *(Auth)* — Customers see only their own orders. Staff see filtered/paginated orders (`status`, `orderType`, `station`, `search`, `dateFrom`, `dateTo`, `sortBy`).
- `GET /api/orders/:id` *(Auth)* — Supports UUID or integer `orderNumber`.
- `PATCH /api/orders/:id/status` *(KITCHEN_STAFF, ADMIN)* — Advances `PENDING -> PREPARING -> READY -> COMPLETED`. Rejects invalid transitions and completed/cancelled orders.
- `POST /api/orders/:id/cancel` *(CUSTOMER when PENDING, CASHIER, ADMIN)* — Cancels order with required reason and updates payment state (`REFUNDED` or `CANCELLED`).

## 5. Payments (`/api/payments`)
- `POST /api/payments` *(CASHIER, ADMIN)* — Record payment for an order.
- `PATCH /api/payments/:id/status` *(CASHIER, ADMIN)* — Transition payment status (`PENDING`, `PAID`, `REFUNDED`, `CANCELLED`). Prevents duplicate `PAID` settlement (`409 Conflict`).

## 6. Analytics, Reports & Management
- `GET /api/analytics/dashboard` *(ADMIN)* — Live PostgreSQL KPIs.
- `GET /api/analytics/sales?period=daily|weekly|monthly` *(ADMIN)* — Sales trend series.
- `GET /api/analytics/products` *(ADMIN)* — Dish sales breakdown.
- `GET /api/analytics/categories` *(ADMIN)* — Category revenue & status distribution.
- `GET /api/reports/sales|orders|products?format=json|csv|pdf` *(ADMIN)* — Exportable reports.
- `GET /api/customers`, `GET /api/customers/:id`, `PATCH /api/customers/:id/status`
- `GET /api/staff`, `POST /api/staff`, `PUT /api/staff/:id` *(ADMIN)*
- `GET /api/settings`, `PUT /api/settings` *(ADMIN)*
- `GET /api/audit-logs` *(ADMIN)*

## 7. Data Structures & Algorithms Lab (`/api/dsa`, ADMIN)
- `GET /api/dsa/overview` — Live Linked List, FIFO Queue, Priority Queue, Stack, BST & Graph states.
- `GET /api/dsa/bst/search/:orderNumber` — BST lookup path & comparison vs Linear Search.
- `GET /api/dsa/graph/traverse?start=...&mode=bfs|dfs` — Counter network traversal.
- `GET /api/dsa/graph/shortest-path?from=...&to=...` — Shortest station path via BFS.
- `GET /api/dsa/search-sort?algo=linear|bubble|insertion&q=...&order=asc|desc` — Live search/sort metrics.
- `POST /api/dsa/undo` — Safe LIFO Stack undo with financial guard & AuditLog entry.
