# Origin backend


# Origins Collection — Backend API

Production-ready **Node.js + TypeScript REST API** powering the Origins premium fashion e-commerce storefront.

The backend is responsible for authentication, catalog management, cart and wishlist functionality, checkout, orders, loyalty points, admin operations, and secure communication with Supabase and Stripe.

> **Architecture:** The Next.js frontend never communicates with Supabase directly. All application logic and database access go through this backend API.

---

## ✨ Features

* 🔐 Email/password authentication
* 🎟️ JWT access tokens with rotating refresh tokens
* 👤 Customer profiles and address management
* 🛍️ Product catalog and collections
* 🏷️ Categories, variants, sizes, colors and inventory
* 🔎 Product search and filtering
* 🛒 Guest and authenticated shopping carts
* ❤️ Wishlist functionality
* 💳 Stripe PaymentIntent checkout
* 📦 Order creation and order history
* 🎁 Loyalty points and customer tiers
* 👑 Admin dashboard APIs
* 🛡️ Role-based access control
* 🚦 Rate limiting
* ✅ Zod request validation
* 🔒 Helmet security headers
* 🌐 CORS allow-list
* 📝 Structured Pino logging
* 🗄️ Supabase PostgreSQL database
* ⚡ Atomic checkout and inventory handling
* 📚 OpenAPI / Swagger API documentation

---

## 🏗️ Architecture

```text
                         ┌──────────────────────┐
                         │   Next.js Frontend   │
                         │   Origins Storefront │
                         └──────────┬───────────┘
                                    │
                              HTTPS / REST
                                    │
                                    ▼
                         ┌──────────────────────┐
                         │   Origins Backend    │
                         │ Node.js + TypeScript │
                         │       Express        │
                         └──────────┬───────────┘
                                    │
                  ┌─────────────────┼─────────────────┐
                  │                 │                 │
                  ▼                 ▼                 ▼
           ┌────────────┐    ┌────────────┐    ┌────────────┐
           │  Supabase  │    │   Stripe   │    │   Auth /   │
           │ PostgreSQL │    │  Payments  │    │   JWT      │
           └────────────┘    └────────────┘    └────────────┘
```

### Important

The frontend **does not access Supabase directly**.

```text
Next.js
   ↓
Origins Backend API
   ↓
Supabase PostgreSQL
```

This keeps database credentials, business rules, authorization and sensitive operations on the server.

---

## 📁 Project Structure

```text
origins-backend/
│
├── src/
│   ├── config/
│   │   ├── env validation
│   │   └── logger
│   │
│   ├── supabase/
│   │   └── backend-only Supabase client
│   │
│   ├── common/
│   │   ├── errors/
│   │   ├── middleware/
│   │   └── utils/
│   │
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── catalog/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── wishlist/
│   │   ├── loyalty/
│   │   └── admin/
│   │
│   ├── routes/
│   ├── app.ts
│   └── server.ts
│
├── supabase/
│   ├── migrations/
│   │   ├── 0001_init_schema.sql
│   │   ├── 0002_checkout_function.sql
│   │   ├── 0003_password_reset_tokens.sql
│   │   └── 0004_checkout_sessions.sql
│   │
│   └── seed.sql
│
├── scripts/
│   └── createAdmin.ts
│
├── docs/
│   └── openapi.yaml
│
├── Dockerfile
├── docker-compose.yml
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

---

# 🔐 Authentication

Origins uses a custom backend authentication system rather than relying on Supabase Auth.

### Access Tokens

Short-lived JWT access tokens are returned to the client and sent using:

```http
Authorization: Bearer <access_token>
```

Default lifetime:

```text
15 minutes
```

### Refresh Tokens

Refresh tokens are:

* Stored hashed in PostgreSQL
* Rotated on every use
* Stored in an `httpOnly` cookie
* Protected with `Secure`
* Protected with `SameSite=strict`
* Revoked when reuse is detected

Default lifetime:

```text
30 days
```

### Roles

The backend supports:

```text
customer
admin
super_admin
```

Authorization is enforced server-side through role-based middleware.

Frontend route protection is considered a UI convenience only — it is **not** the security boundary.

---

# 🛒 Guest Cart

Guests can add products to their cart without creating an account.

A secure opaque cookie is used:

```text
origins_guest_token
```

The token maps to a persistent cart in PostgreSQL.

When a guest registers or logs in, the guest cart can be merged into the authenticated user's cart.

---

# 💳 Checkout & Stripe

Stripe is used for payment processing.

The backend creates PaymentIntents and processes Stripe webhook events.

Checkout operations are designed to prevent inventory race conditions.

### Atomic checkout

Stock decrement, order creation, order items and loyalty points are handled through a PostgreSQL function:

```text
fn_complete_checkout
```

The function:

* Locks relevant inventory rows
* Re-validates stock
* Prevents overselling
* Creates the order atomically
* Creates order items
* Awards loyalty points
* Handles duplicate Stripe webhook delivery safely

The checkout operation is therefore safe against concurrent purchases of the last available inventory.

---

# 🗄️ Database

Supabase is used as the managed PostgreSQL database.

Database migrations are located in:

```text
supabase/migrations/
```

Run them in order:

```text
0001_init_schema.sql
0002_checkout_function.sql
0003_password_reset_tokens.sql
0004_checkout_sessions.sql
```

Optional development seed data:

```text
supabase/seed.sql
```

> The backend uses the Supabase **service-role key** server-side. This key must never be exposed to the frontend.

---

# 🚀 Getting Started

## 1. Clone the repository

```bash
git clone https://github.com/Ayesha1130/Origins-backend.git
cd Origins-backend
```

## 2. Install dependencies

```bash
npm install
```

## 3. Configure environment variables

Create a local `.env` file from the example:

```bash
cp .env.example .env
```

Then configure your environment variables.

### Required backend variables

```env
NODE_ENV=development
PORT=4000
API_BASE_PATH=/api

CORS_ALLOWED_ORIGINS=http://localhost:3000

SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=

JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=

JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=30d

REFRESH_COOKIE_NAME=origins_refresh_token
GUEST_CART_COOKIE_NAME=origins_guest_token

STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

CURRENCY=usd

LOYALTY_POINTS_PER_CURRENCY_UNIT=1

LOG_LEVEL=info
```

### ⚠️ Never commit `.env`

The following files should remain private:

```text
.env
.env.local
.env.production
```

Only `.env.example` should be committed to GitHub.

---

# 👑 Create Admin User

After configuring the database:

```bash
npm run create-admin -- admin@yourdomain.com "StrongPassword!" "Admin User" super_admin
```

Available roles:

```text
customer
admin
super_admin
```

---

# ▶️ Run the Backend

Development mode:

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:4000
```

API base URL:

```text
http://localhost:4000/api
```

Swagger documentation:

```text
http://localhost:4000/docs
```

Swagger is available in non-production environments.

---

# 🔗 Frontend Integration

The Origins Next.js frontend communicates with this backend through:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

The frontend should call:

```text
http://localhost:4000/api/...
```

Example:

```text
GET    /api/products
GET    /api/collections
GET    /api/categories

POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/refresh
POST   /api/auth/logout

GET    /api/cart
POST   /api/cart

GET    /api/wishlist

POST   /api/checkout
GET    /api/orders
```

The exact API contract is available in:

```text
docs/openapi.yaml
```

---

# 📡 API Response Format

All endpoints follow a consistent response envelope:

```json
{
  "data": {},
  "error": null,
  "meta": null
}
```

For errors:

```json
{
  "data": null,
  "error": {
    "message": "Product not found",
    "code": "NOT_FOUND"
  },
  "meta": null
}
```

Paginated responses can include:

```json
{
  "data": [],
  "error": null,
  "meta": {
    "page": 1,
    "perPage": 24,
    "total": 132
  }
}
```

---

# 🧪 Development Scripts

| Command                | Description                        |
| ---------------------- | ---------------------------------- |
| `npm run dev`          | Start development server           |
| `npm run build`        | Build production TypeScript output |
| `npm start`            | Start compiled production server   |
| `npm run lint`         | Run ESLint                         |
| `npm run lint:fix`     | Automatically fix lint issues      |
| `npm run typecheck`    | Run TypeScript type checking       |
| `npm test`             | Run Vitest tests                   |
| `npm run create-admin` | Create an admin user               |

---

# 🛡️ Security

The backend includes several production-oriented security measures:

* [x] Helmet security headers
* [x] CORS allow-list
* [x] Request validation with Zod
* [x] bcrypt password hashing
* [x] JWT access tokens
* [x] Rotating refresh tokens
* [x] Refresh-token reuse detection
* [x] HTTP-only authentication cookies
* [x] Role-based authorization
* [x] Rate limiting
* [x] Stripe webhook signature verification
* [x] Atomic inventory operations
* [x] PostgreSQL Row Level Security
* [x] Structured logging
* [x] Request IDs
* [x] Secret redaction in logs
* [x] Centralized error handling
* [x] No sensitive Supabase credentials exposed to clients

---

# 🐳 Docker

Build the production image:

```bash
docker build -t origins-backend .
```

Run the container:

```bash
docker run --env-file .env -p 4000:4000 origins-backend
```

The project also includes:

```text
docker-compose.yml
```

for container-based development/deployment workflows.

---

# 💰 Stripe Local Webhook Testing

Install the Stripe CLI and run:

```bash
stripe listen --forward-to localhost:4000/api/checkout/webhook
```

Stripe will provide a webhook signing secret similar to:

```text
whsec_...
```

Add it to your local `.env`:

```env
STRIPE_WEBHOOK_SECRET=whsec_...
```

---

# 🚀 Production Deployment

The backend can be deployed to Node.js-compatible hosting platforms such as:

* Render
* Railway
* Fly.io
* AWS ECS
* Docker-based infrastructure

Production deployment should configure:

```env
NODE_ENV=production
```

and provide production values for:

```text
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
JWT_ACCESS_SECRET
JWT_REFRESH_SECRET
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
CORS_ALLOWED_ORIGINS
```

### CORS

The production frontend origin must be added to:

```env
CORS_ALLOWED_ORIGINS=https://your-frontend-domain.com
```

Never use:

```text
*
```

for production authentication flows.

---

# 🔄 Frontend + Backend Architecture

The complete Origins project is separated into two applications:

```text
Origins
│
├── Origins Web
│   └── Next.js + React + TypeScript
│
└── Origins Backend
    └── Node.js + Express + TypeScript
        │
        ├── Supabase PostgreSQL
        └── Stripe
```

### Responsibilities

**Frontend**

```text
UI
Pages
Components
Client state
Product browsing
Cart UI
Checkout UI
Account UI
Admin UI
```

**Backend**

```text
Authentication
Authorization
Business logic
Database access
Inventory
Cart persistence
Orders
Payments
Wishlist
Loyalty
Admin operations
```

This separation allows the frontend and backend to evolve independently and also makes the API reusable for future clients such as mobile applications.

---

# 📌 Project Status

**Origins Collection Backend**

Production-oriented e-commerce API supporting the Origins storefront MVP.

### Core modules

```text
Authentication       ✅
Users & Addresses    ✅
Collections          ✅
Categories           ✅
Products             ✅
Variants             ✅
Search               ✅
Cart                 ✅
Wishlist             ✅
Checkout             ✅
Stripe Integration   ✅
Orders               ✅
Loyalty              ✅
Admin                ✅
RBAC                 ✅
API Documentation    ✅
Docker Support       ✅
```

---

## 📄 License

This project is a portfolio / product development project for the Origins Collection storefront.

 
 
