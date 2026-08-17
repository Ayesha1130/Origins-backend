# Origins Collection — Backend API

Production-ready Node.js and TypeScript REST API for the Origins premium fashion e-commerce storefront.

The backend handles authentication, products, collections, categories, cart, wishlist, checkout, orders, loyalty points, and admin operations.

The Next.js frontend communicates with this API. The frontend does not access Supabase directly.

## Tech Stack

* Node.js
* TypeScript
* Express
* Supabase PostgreSQL
* Stripe
* JWT Authentication
* Zod
* Pino
* Vitest
* Docker

## Features

* Email and password authentication
* JWT access and refresh tokens
* Customer profiles and addresses
* Product catalog
* Collections and categories
* Product variants and inventory
* Product search and filtering
* Guest shopping cart
* Authenticated shopping cart
* Wishlist
* Stripe checkout
* Order management
* Loyalty points
* Admin dashboard APIs
* Role-based access control
* Request validation
* Rate limiting
* Security headers
* Structured logging
* OpenAPI / Swagger documentation

## Project Structure

```text
src/
├── config/
├── supabase/
├── common/
│   ├── errors/
│   ├── middleware/
│   └── utils/
├── modules/
│   ├── auth/
│   ├── users/
│   ├── catalog/
│   ├── cart/
│   ├── checkout/
│   ├── orders/
│   ├── wishlist/
│   ├── loyalty/
│   └── admin/
├── routes/
├── app.ts
└── server.ts

supabase/
├── migrations/
└── seed.sql

scripts/
└── createAdmin.ts

docs/
└── openapi.yaml
```

## Database

Supabase is used as the PostgreSQL database.

Database migrations are located in:

```text
supabase/migrations/
```

Run the migrations in this order:

```text
0001_init_schema.sql
0002_checkout_function.sql
0003_password_reset_tokens.sql
0004_checkout_sessions.sql
```

Optional development seed data is available in:

```text
supabase/seed.sql
```

The backend uses the Supabase service-role key. This key must never be exposed to the frontend.

## Authentication

Authentication is implemented in the backend.

Access tokens are short-lived JWTs and are sent using:

```text
Authorization: Bearer <token>
```

Refresh tokens are stored securely and rotated when used.

Supported roles:

```text
customer
admin
super_admin
```

Admin routes are protected with server-side role-based authorization.

## Guest Cart

Guests can use the shopping cart without creating an account.

A secure guest token is stored in an HTTP-only cookie.

When a guest logs in or registers, the guest cart can be merged with the user's account cart.

## Checkout

Stripe is used for payment processing.

Checkout inventory and order creation are handled atomically using a PostgreSQL function.

The checkout process:

1. Validates product inventory.
2. Locks the required inventory rows.
3. Creates the order.
4. Creates order items.
5. Updates inventory.
6. Awards loyalty points.
7. Handles duplicate Stripe webhook events safely.

This helps prevent inventory from being oversold during concurrent purchases.

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Ayesha1130/Origins-backend.git
cd Origins-backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create environment file

Copy `.env.example` to `.env`.

```bash
cp .env.example .env
```

Configure the required values:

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

STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

CURRENCY=usd
```

Never commit `.env` or any file containing real secrets.

Only `.env.example` should be committed to GitHub.

## Create Admin User

To create an administrator:

```bash
npm run create-admin -- admin@yourdomain.com "StrongPassword!" "Admin User" super_admin
```

## Run Development Server

```bash
npm run dev
```

The API will run at:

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

## Frontend Integration

The Origins Next.js frontend uses:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

The frontend communicates with the backend through API endpoints such as:

```text
GET  /api/products
GET  /api/collections
GET  /api/categories

POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/logout

GET  /api/cart
POST /api/cart

GET  /api/wishlist

POST /api/checkout

GET  /api/orders
```

The complete API contract is available in:

```text
docs/openapi.yaml
```

## API Response Format

Successful responses use:

```json
{
  "data": {},
  "error": null,
  "meta": null
}
```

Error responses use:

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

## Available Scripts

| Command                | Description              |
| ---------------------- | ------------------------ |
| `npm run dev`          | Start development server |
| `npm run build`        | Build production server  |
| `npm start`            | Start production server  |
| `npm run lint`         | Run ESLint               |
| `npm run lint:fix`     | Fix ESLint issues        |
| `npm run typecheck`    | Run TypeScript checks    |
| `npm test`             | Run tests                |
| `npm run create-admin` | Create an admin user     |

## Security

The backend includes:

* Helmet security headers
* CORS protection
* Zod request validation
* bcrypt password hashing
* JWT authentication
* Refresh-token rotation
* HTTP-only cookies
* Role-based authorization
* Rate limiting
* Stripe webhook verification
* Atomic inventory updates
* PostgreSQL Row Level Security
* Structured logging
* Request IDs
* Centralized error handling
* Secret redaction

## Docker

Build the Docker image:

```bash
docker build -t origins-backend .
```

Run the container:

```bash
docker run --env-file .env -p 4000:4000 origins-backend
```

## Stripe Local Testing

For local Stripe webhook testing:

```bash
stripe listen --forward-to localhost:4000/api/checkout/webhook
```

Copy the generated webhook secret into:

```env
STRIPE_WEBHOOK_SECRET=whsec_...
```

## Production Deployment

The backend can be deployed to any Node.js-compatible hosting platform, including:

* Render
* Railway
* Fly.io
* AWS
* Docker-based infrastructure

Production environment variables must be configured securely.

The production frontend domain must be added to:

```env
CORS_ALLOWED_ORIGINS=https://your-frontend-domain.com
```

## Origins Project

Origins is structured as two separate applications:

* `Origins Web` — Next.js frontend
* `Origins Backend` — Node.js REST API

The frontend handles the user interface and client experience.

The backend handles authentication, business logic, database operations, payments, orders, inventory, and administration.

## License

This project is a portfolio and product development project for the Origins Collection storefront.
