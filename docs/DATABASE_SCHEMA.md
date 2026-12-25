# PostgreSQL Database Schema Documentation

All data is persisted in normalized PostgreSQL tables managed via Prisma ORM (`backend/prisma/schema.prisma`).

## Core Tables

1. **`roles`**: Stores `ADMIN`, `CASHIER`, `KITCHEN_STAFF`, `CUSTOMER`.
2. **`users`**: User accounts with UUID PK, unique `email`, bcrypt `password_hash`, `role_id` FK, `is_active`, and reset token fields.
3. **`categories`**: Menu categories (`Fast Food`, `Beverages`, `South Indian`, `Chinese`, `Snacks`, `Meals`).
4. **`preparation_stations`**: Kitchen stations and counters (`Billing Desk`, `Burger Station`, `Pizza Station`, `Beverage Counter`, `Dosa Counter`, `Chinese Wok`, `Snack Counter`, `Meals Counter`, `Pickup & Delivery Counter`).
5. **`station_connections`**: Persistent undirected graph edges linking stations for BFS/DFS routing.
6. **`food_items`**: Menu dishes with unique `food_code` (101–108+), `Decimal(10,2)` INR price, `category_id` FK, `station_id` FK, availability, vegetarian, and featured flags.
7. **`orders`**: Customer orders with unique auto-increment `order_number`, optional `customer_id` FK, `created_by_id` FK, `order_type` (`VIP`/`EXPRESS`/`NORMAL`), numeric `priority` (`1`/`2`/`3`), `status`, `subtotal`, `gst_rate`, `gst_amount`, `total_amount` (`Decimal`), and `idempotency_key`.
8. **`order_items`**: Line items with **historical snapshot columns** (`item_name`, `item_category`, `station_name`, `unit_price`, `quantity`, `subtotal`) and `food_item_id` FK (`ON DELETE SET NULL`), guaranteeing historical receipts remain immutable even if a menu item is later edited or deleted.
9. **`payments`**: 1-to-1 order payment record (`CASH_AT_COUNTER` or `PAY_AT_PICKUP`) with status (`PENDING`, `PAID`, `REFUNDED`, `CANCELLED`).
10. **`order_status_history`**: Full audit trail of every status transition per order (`from_status`, `to_status`, `changed_by_id`, `note`, `created_at`).
11. **`system_settings`**: Configurable canteen metadata and `gst_rate` (default `5.00%`).
12. **`audit_logs`**: Security and operational audit trail for logins, menu edits, order actions, payments, settings updates, and stack undo events.
