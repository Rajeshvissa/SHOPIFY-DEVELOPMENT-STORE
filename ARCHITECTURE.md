# Architecture Documentation
## Shopify Data Ingestion & Insights Service

### Table of Contents
1. [High-Level Architecture](#high-level-architecture)
2. [System Components](#system-components)
3. [Data Flow](#data-flow)
4. [Database Schema](#database-schema)
5. [API Architecture](#api-architecture)
6. [Multi-Tenancy Implementation](#multi-tenancy-implementation)
7. [Security Architecture](#security-architecture)
8. [Deployment Architecture](#deployment-architecture)

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER (React)                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌────────────┐ │
│  │   Login/    │  │  Dashboard  │  │  Settings   │  │   Charts   │ │
│  │  Register   │  │    View     │  │    Page     │  │ (Recharts) │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └────────────┘ │
│                                                                       │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │            API Client (Axios + JWT Interceptor)                │  │
│  └───────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  │ HTTPS/REST API
                                  │ JSON Payloads
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    APPLICATION LAYER (Node.js/Express)               │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                      API Gateway Layer                          │ │
│  │  • CORS Configuration                                           │ │
│  │  • Request Parsing (JSON/URL-encoded)                           │ │
│  │  • Error Handling Middleware                                    │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                                                                       │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────────┐   │
│  │ Auth Middleware │  │  Webhook Auth   │  │  Rate Limiting   │   │
│  │  (JWT Verify)   │  │  (HMAC SHA256)  │  │   (Future)       │   │
│  └─────────────────┘  └─────────────────┘  └──────────────────┘   │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │                         ROUTE HANDLERS                           ││
│  │                                                                   ││
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          ││
│  │  │ Auth Routes  │  │Analytics API │  │ Shopify API  │          ││
│  │  │ • Register   │  │ • Overview   │  │ • Sync       │          ││
│  │  │ • Login      │  │ • Trends     │  │ • Test Conn  │          ││
│  │  │ • GetMe      │  │ • Customers  │  │ • Webhooks   │          ││
│  │  │ • Config     │  │ • Products   │  │              │          ││
│  │  └──────────────┘  └──────────────┘  └──────────────┘          ││
│  │                                                                   ││
│  │  ┌──────────────────────────────────────────────────┐           ││
│  │  │           Webhook Endpoints (7 handlers)          │           ││
│  │  │  • orders/create    • customers/create            │           ││
│  │  │  • orders/updated   • customers/update            │           ││
│  │  │  • products/create  • products/update             │           ││
│  │  │  • checkouts/create                               │           ││
│  │  └──────────────────────────────────────────────────┘           ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │                       SERVICE LAYER                              ││
│  │                                                                   ││
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ ││
│  │  │ Shopify Service │  │Ingestion Service│  │  Sync Service   │ ││
│  │  │ • API Client    │  │ • Customers     │  │ • Scheduler     │ ││
│  │  │ • Get Data      │  │ • Orders        │  │ • All Tenants   │ ││
│  │  │ • Create Hooks  │  │ • Products      │  │ • Error Handle  │ ││
│  │  │                 │  │ • Events        │  │                 │ ││
│  │  └─────────────────┘  └─────────────────┘  └─────────────────┘ ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │                  BACKGROUND PROCESSES                            ││
│  │  ┌──────────────────────────────────────────────────┐           ││
│  │  │  Cron Scheduler (node-cron)                       │           ││
│  │  │  • Runs every 6 hours: 0 */6 * * *                │           ││
│  │  │  • Syncs all tenant data automatically            │           ││
│  │  │  • Logs sync results and errors                   │           ││
│  │  └──────────────────────────────────────────────────┘           ││
│  └─────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  │ Prisma ORM
                                  │ Connection Pooling
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    DATA LAYER (MySQL Database)                       │
│                                                                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │   Tenants    │  │  Customers   │  │   Products   │              │
│  │ ─────────────│  │ ─────────────│  │ ─────────────│              │
│  │ id           │  │ id           │  │ id           │              │
│  │ email        │◄─┤ tenantId     │◄─┤ tenantId     │              │
│  │ password     │  │ shopifyId    │  │ shopifyId    │              │
│  │ storeName    │  │ name         │  │ title        │              │
│  │ shopifyDomain│  │ email        │  │ price        │              │
│  │ accessToken  │  │ totalSpent   │  │ inventory    │              │
│  │ createdAt    │  │ ordersCount  │  │ vendor       │              │
│  └──────────────┘  │ createdAt    │  │ createdAt    │              │
│                    └──────────────┘  └──────────────┘              │
│                                                                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │    Orders    │  │  OrderItems  │  │CustomEvents  │              │
│  │ ─────────────│  │ ─────────────│  │ ─────────────│              │
│  │ id           │  │ id           │  │ id           │              │
│  │ tenantId     │──┤ orderId      │  │ tenantId     │              │
│  │ customerId   │  │ productId    │  │ eventType    │              │
│  │ shopifyId    │  │ quantity     │  │ customerEmail│              │
│  │ orderNumber  │  │ price        │  │ metadata     │              │
│  │ totalPrice   │  │ createdAt    │  │ occurredAt   │              │
│  │ financialSt..│  └──────────────┘  │ createdAt    │              │
│  │ fulfillmentS │                     └──────────────┘              │
│  │ createdAt    │                                                    │
│  └──────────────┘                                                    │
│                                                                       │
│  Indexes:                                                             │
│  • tenantId_shopifyId (composite unique) on Customers, Products      │
│  • tenantId on all tables for query optimization                     │
│  • email on Tenants (unique)                                         │
│  • createdAt on Orders, Customers for time-based queries             │
└─────────────────────────────────────────────────────────────────────┘
                                  ▲
                                  │
                    ┌─────────────┴─────────────┐
                    │                           │
                    │  Webhooks / API Polling   │
                    │                           │
                    ▼                           ▼
┌──────────────────────────┐    ┌──────────────────────────┐
│   Shopify Store #1       │    │   Shopify Store #2       │
│  (Tenant 1)              │    │  (Tenant 2)              │
│  • Customers             │    │  • Customers             │
│  • Orders                │    │  • Orders                │
│  • Products              │    │  • Products              │
│  • Checkouts             │    │  • Checkouts             │
└──────────────────────────┘    └──────────────────────────┘
```

---

## System Components

### 1. Frontend (React)

**Technology Stack:**
- React 18.2.0
- React Router 6.20.1 for navigation
- Recharts 2.10.3 for data visualization
- Axios for API communication

**Key Components:**
```
client/src/
├── components/
│   ├── Login.js          - Authentication form
│   ├── Register.js       - Tenant onboarding form
│   ├── Dashboard.js      - Main analytics dashboard
│   ├── Settings.js       - Shopify configuration
│   └── Navbar.js         - Navigation bar
├── api.js                - Axios client with JWT interceptor
├── App.js                - Main app with routing
└── index.js              - Entry point
```

**Features:**
- JWT token management in localStorage
- Protected routes with authentication check
- Responsive UI design
- Real-time data visualization
- Date range filtering
- Manual sync trigger

### 2. Backend (Node.js/Express)

**Technology Stack:**
- Node.js 16+
- Express.js 4.18.2
- Prisma ORM 5.22.0
- bcryptjs for password hashing
- jsonwebtoken for JWT
- node-cron for scheduling
- @shopify/shopify-api for Shopify integration

**Directory Structure:**
```
server/
├── config/
│   └── database.js       - Prisma client configuration
├── middleware/
│   └── auth.js           - JWT authentication middleware
├── routes/
│   ├── auth.js           - Authentication endpoints
│   ├── shopify.js        - Shopify integration endpoints
│   ├── analytics.js      - Analytics API endpoints
│   └── webhooks.js       - Webhook handlers
├── services/
│   ├── shopifyService.js - Shopify API client
│   ├── ingestionService.js - Data ingestion logic
│   └── syncService.js    - Scheduled sync service
├── prisma/
│   ├── schema.prisma     - Database schema
│   └── seed.js           - Sample data seeder
└── server.js             - Main application entry
```

### 3. Database (MySQL)

**ORM:** Prisma
**Provider:** MySQL 8.0+

**Models:**
- Tenants (6 fields)
- Customers (9 fields)
- Products (10 fields)
- Orders (10 fields)
- OrderItems (6 fields)
- CustomEvents (7 fields)

---

## Data Flow

### User Registration Flow
```
1. User submits registration form
   ↓
2. Frontend: POST /api/auth/register
   ↓
3. Backend validates email uniqueness
   ↓
4. Password hashed with bcrypt (10 rounds)
   ↓
5. Tenant record created in database
   ↓
6. JWT token generated (7-day expiry)
   ↓
7. Token returned to client
   ↓
8. Client stores token in localStorage
   ↓
9. Redirect to Dashboard
```

### Shopify Data Sync Flow
```
1. User clicks "Sync Shopify Data" OR Cron triggers
   ↓
2. Retrieve tenant's Shopify credentials
   ↓
3. ShopifyService.getCustomers() → Shopify API
   ↓
4. IngestionService.ingestCustomers(data)
   ↓
5. Upsert customers using tenantId + shopifyId
   ↓
6. Repeat for: Orders → Products → Checkouts
   ↓
7. Return sync results
   ↓
8. Dashboard refreshes to show new data
```

### Webhook Processing Flow
```
1. Event occurs in Shopify (e.g., new order)
   ↓
2. Shopify sends POST to /api/webhooks/orders-create
   ↓
3. Webhook auth verifies HMAC signature (production only)
   ↓
4. Extract tenant from Shopify domain header
   ↓
5. Parse order data from request body
   ↓
6. Find or create customer record
   ↓
7. Upsert order with line items
   ↓
8. Return 200 OK to Shopify
   ↓
9. Data immediately available in dashboard
```

### Analytics Query Flow
```
1. Dashboard loads, requests /api/analytics/overview
   ↓
2. JWT middleware validates token
   ↓
3. Extract tenantId from token payload
   ↓
4. Prisma aggregates data filtered by tenantId
   ↓
5. Calculate metrics:
   - COUNT customers
   - SUM totalPrice from orders
   - AVG order value
   ↓
6. Return JSON response
   ↓
7. Frontend displays in cards/charts
```

---

## Database Schema

### Prisma Schema Details

```prisma
model Tenant {
  id            Int      @id @default(autoincrement())
  email         String   @unique
  password      String
  storeName     String?
  shopifyDomain String?
  accessToken   String?
  createdAt     DateTime @default(now())

  customers     Customer[]
  products      Product[]
  orders        Order[]
  customEvents  CustomEvent[]

  @@map("tenants")
}

model Customer {
  id           Int      @id @default(autoincrement())
  tenantId     Int
  shopifyId    String
  firstName    String?
  lastName     String?
  email        String?
  phone        String?
  totalSpent   Float    @default(0)
  ordersCount  Int      @default(0)
  createdAt    DateTime @default(now())

  tenant       Tenant   @relation(fields: [tenantId], references: [id])
  orders       Order[]

  @@unique([tenantId, shopifyId], name: "tenantId_shopifyId")
  @@index([tenantId])
  @@map("customers")
}

model Product {
  id           Int      @id @default(autoincrement())
  tenantId     Int
  shopifyId    String
  title        String
  description  String?  @db.Text
  price        Float
  comparePrice Float?
  sku          String?
  inventory    Int      @default(0)
  vendor       String?
  productType  String?
  createdAt    DateTime @default(now())

  tenant       Tenant      @relation(fields: [tenantId], references: [id])
  orderItems   OrderItem[]

  @@unique([tenantId, shopifyId], name: "tenantId_shopifyId")
  @@index([tenantId])
  @@map("products")
}

model Order {
  id                Int      @id @default(autoincrement())
  tenantId          Int
  customerId        Int?
  shopifyId         String
  orderNumber       String
  totalPrice        Float
  subtotalPrice     Float?
  taxPrice          Float?
  financialStatus   String
  fulfillmentStatus String?
  createdAt         DateTime @default(now())

  tenant       Tenant      @relation(fields: [tenantId], references: [id])
  customer     Customer?   @relation(fields: [customerId], references: [id])
  orderItems   OrderItem[]

  @@unique([tenantId, shopifyId], name: "tenantId_shopifyId")
  @@index([tenantId])
  @@index([createdAt])
  @@map("orders")
}

model OrderItem {
  id        Int      @id @default(autoincrement())
  orderId   Int
  productId Int?
  quantity  Int
  price     Float
  total     Float
  createdAt DateTime @default(now())

  order     Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product   Product? @relation(fields: [productId], references: [id])

  @@map("order_items")
}

model CustomEvent {
  id            Int      @id @default(autoincrement())
  tenantId      Int
  eventType     String
  customerEmail String?
  shopifyId     String?
  metadata      Json?
  occurredAt    DateTime
  createdAt     DateTime @default(now())

  tenant       Tenant   @relation(fields: [tenantId], references: [id])

  @@index([tenantId])
  @@index([eventType])
  @@map("custom_events")
}
```

### Key Design Decisions:

1. **Composite Unique Keys**: `tenantId + shopifyId` ensures data uniqueness per tenant
2. **Cascade Deletes**: OrderItems cascade on Order delete
3. **Indexes**: Optimized for tenant-filtered queries
4. **JSON Metadata**: Flexible event data storage
5. **Float for Currency**: Precision for monetary values

---

## API Architecture

### RESTful API Design

**Base URL:** `http://localhost:5000/api`

### Authentication Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | No | Create new tenant account |
| POST | `/auth/login` | No | Authenticate and get JWT |
| GET | `/auth/me` | Yes | Get current user info |
| PUT | `/auth/shopify-config` | Yes | Update Shopify credentials |

### Shopify Integration Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/shopify/sync` | Yes | Manually sync Shopify data |
| POST | `/shopify/test-connection` | Yes | Test Shopify API connection |
| POST | `/shopify/setup-webhooks` | Yes | Register webhooks with Shopify |

### Analytics Endpoints

| Method | Endpoint | Auth | Query Params | Description |
|--------|----------|------|--------------|-------------|
| GET | `/analytics/overview` | Yes | - | Dashboard summary stats |
| GET | `/analytics/top-customers` | Yes | `limit=5` | Top customers by spend |
| GET | `/analytics/orders-by-date` | Yes | `startDate`, `endDate` | Filtered orders |
| GET | `/analytics/revenue-trend` | Yes | `days=30` | Daily revenue data |
| GET | `/analytics/product-performance` | Yes | - | Product sales stats |
| GET | `/analytics/customer-growth` | Yes | `days=30` | New customers trend |
| GET | `/analytics/custom-events` | Yes | `eventType` | Event data |
| GET | `/analytics/order-status` | Yes | - | Order status breakdown |

### Webhook Endpoints

| Method | Endpoint | Auth | Shopify Topic |
|--------|----------|------|---------------|
| POST | `/webhooks/orders-create` | Webhook | `orders/create` |
| POST | `/webhooks/orders-updated` | Webhook | `orders/updated` |
| POST | `/webhooks/customers-create` | Webhook | `customers/create` |
| POST | `/webhooks/customers-update` | Webhook | `customers/update` |
| POST | `/webhooks/products-create` | Webhook | `products/create` |
| POST | `/webhooks/products-update` | Webhook | `products/update` |
| POST | `/webhooks/checkouts-create` | Webhook | `checkouts/create` |

### Response Format

**Success Response:**
```json
{
  "message": "Operation successful",
  "data": { ... }
}
```

**Error Response:**
```json
{
  "error": "Error message description"
}
```

---

## Multi-Tenancy Implementation

### Strategy: Shared Database, Row-Level Isolation

**Key Principles:**
1. Every table has `tenantId` foreign key
2. JWT token contains `tenantId` claim
3. All queries filter by `tenantId`
4. Prisma middleware enforces tenant isolation

### Implementation:

**JWT Payload:**
```javascript
{
  tenantId: 123,
  email: "user@example.com",
  iat: 1234567890,
  exp: 1234567890
}
```

**Query Example:**
```javascript
// Always filter by tenantId from JWT
const customers = await prisma.customer.findMany({
  where: { tenantId: req.tenantId }
});
```

**Upsert Logic:**
```javascript
await prisma.customer.upsert({
  where: {
    tenantId_shopifyId: {
      tenantId: tenantId,
      shopifyId: customer.id.toString()
    }
  },
  update: { /* data */ },
  create: { tenantId, /* data */ }
});
```

### Benefits:
- ✅ Complete data isolation
- ✅ Efficient resource usage
- ✅ Simple backup/restore
- ✅ Cost-effective scaling

### Trade-offs:
- ⚠️ Requires careful query design
- ⚠️ Can't use database-level isolation
- ⚠️ Schema changes affect all tenants

---

## Security Architecture

### Authentication & Authorization

1. **Password Security:**
   - bcrypt hashing with salt rounds = 10
   - Never store plaintext passwords
   - Password validation on client & server

2. **JWT Tokens:**
   - 7-day expiration
   - Signed with secret key
   - Stored in localStorage (client)
   - Sent via Authorization header

3. **Middleware Protection:**
```javascript
// routes/analytics.js
router.get('/overview', authMiddleware, async (req, res) => {
  // req.tenantId automatically available
});
```

4. **Webhook Verification:**
```javascript
// HMAC SHA256 signature verification
const hmac = crypto
  .createHmac('sha256', process.env.SHOPIFY_WEBHOOK_SECRET)
  .update(rawBody)
  .digest('base64');

if (hmac !== shopifyHmac) {
  return res.status(401).json({ error: 'Invalid webhook signature' });
}
```

### Data Security

1. **Environment Variables:**
   - Sensitive credentials in `.env`
   - Never committed to Git
   - Different values per environment

2. **SQL Injection Prevention:**
   - Prisma ORM parameterized queries
   - No raw SQL with user input

3. **CORS Configuration:**
```javascript
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
```

### Production Security Checklist

- [ ] Enable webhook signature verification
- [ ] Use HTTPS only
- [ ] Implement rate limiting
- [ ] Add request validation middleware
- [ ] Enable database connection encryption
- [ ] Set secure HTTP headers (helmet.js)
- [ ] Implement audit logging
- [ ] Regular dependency updates

---

## Deployment Architecture

### Production Stack

```
┌──────────────────────────────────────────┐
│          Users (HTTPS Traffic)           │
└──────────────────────────────────────────┘
                    │
        ┌───────────┴───────────┐
        │                       │
        ▼                       ▼
┌──────────────┐       ┌──────────────┐
│   Vercel     │       │   Render     │
│  (Frontend)  │       │  (Backend)   │
│              │       │              │
│  • React App │       │  • Node.js   │
│  • CDN       │◄─────►│  • Express   │
│  • Edge      │ API   │  • Prisma    │
│  • Auto SSL  │ Calls │  • Cron      │
└──────────────┘       └──────────────┘
                              │
                              │ MySQL
                              │ Connection
                              ▼
                    ┌──────────────────┐
                    │   PlanetScale/   │
                    │   Railway/RDS    │
                    │   (MySQL DB)     │
                    │                  │
                    │  • Managed       │
                    │  • Backups       │
                    │  • Replication   │
                    └──────────────────┘
                              ▲
                              │ Webhooks
                              │
                    ┌──────────────────┐
                    │  Shopify Stores  │
                    │  (External API)  │
                    └──────────────────┘
```

### Environment Configuration

**Frontend (.env.production):**
```
REACT_APP_API_URL=https://your-backend.onrender.com/api
```

**Backend (.env.production):**
```
DATABASE_URL=mysql://user:pass@host:3306/dbname
JWT_SECRET=your_production_secret_key_min_32_chars
SHOPIFY_WEBHOOK_SECRET=your_webhook_secret
FRONTEND_URL=https://your-frontend.vercel.app
NODE_ENV=production
PORT=5000
```

### Deployment Steps

**Frontend (Vercel):**
1. Connect GitHub repository
2. Set root directory: `client`
3. Build command: `npm run build`
4. Output directory: `build`
5. Environment variables: `REACT_APP_API_URL`

**Backend (Render):**
1. Connect GitHub repository
2. Build command: `npm install && npm run prisma:generate`
3. Start command: `npm start`
4. Environment variables: All production vars
5. Auto-deploy on push to main

**Database:**
1. Create managed MySQL instance
2. Run migrations: `npx prisma migrate deploy`
3. Seed data (optional): `npm run prisma:seed`
4. Configure connection pooling
5. Enable automated backups

---

## Assumptions & Constraints

### Technical Assumptions

1. **Data Volume:**
   - < 100,000 orders per tenant
   - < 50,000 customers per tenant
   - < 10,000 products per tenant

2. **Sync Frequency:**
   - 6-hour automatic sync sufficient
   - Webhooks handle real-time updates
   - Manual sync available for on-demand

3. **Concurrency:**
   - Single-server deployment initially
   - Horizontal scaling when needed
   - Database connection pool = 10

4. **Browser Support:**
   - Modern browsers (Chrome, Firefox, Safari, Edge)
   - JavaScript enabled
   - LocalStorage available

### Business Assumptions

1. **Shopify Access:**
   - Users have Shopify Admin API access
   - Required scopes granted
   - Valid access tokens

2. **Single Store:**
   - One Shopify store per tenant
   - Multi-store future enhancement

3. **Currency:**
   - All amounts in USD
   - No currency conversion

4. **Timezone:**
   - UTC for all timestamps
   - Client-side formatting

---

## Next Steps for Production

### Immediate (Month 1)

- [ ] Implement comprehensive error logging (Winston)
- [ ] Add request validation (Joi/Yup)
- [ ] Enable webhook signature verification
- [ ] Setup monitoring (New Relic/DataDog)
- [ ] Implement rate limiting
- [ ] Add API documentation (Swagger)

### Short-term (Quarter 1)

- [ ] Implement Redis caching
- [ ] Add pagination to all list endpoints
- [ ] Background job queue (Bull)
- [ ] Email notifications
- [ ] CSV export functionality
- [ ] Advanced analytics (cohort analysis)

### Long-term (Year 1)

- [ ] Microservices architecture
- [ ] Multi-store support
- [ ] Role-based access control
- [ ] Custom dashboard widgets
- [ ] Mobile app (React Native)
- [ ] GraphQL API

---

**Document Version:** 1.0  
**Last Updated:** December 2025  
**Author:** Xeno FDE Internship Candidate
