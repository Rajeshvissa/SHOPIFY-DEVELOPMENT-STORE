# Shopify Data Ingestion & Insights Service

A multi-tenant Shopify data ingestion and analytics platform that helps retailers onboard, integrate, and analyze their customer data.

![Architecture](https://img.shields.io/badge/Architecture-Multi--Tenant-blue)
![Database](https://img.shields.io/badge/Database-MySQL-orange)
![Backend](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-green)
![Frontend](https://img.shields.io/badge/Frontend-React-blue)

## 🚀 Features

### ✅ Implemented Functionalities

1. **Multi-Tenant Architecture**
   - Complete tenant isolation with unique identifiers
   - Secure email-based authentication with JWT tokens
   - Tenant onboarding and management

2. **Shopify Data Ingestion**
   - **Customers**: Full customer data sync with spend tracking
   - **Orders**: Complete order history with line items
   - **Products**: Product catalog with inventory tracking
   - **Custom Events**: Cart abandoned and checkout started events
   - Real-time webhook integration for automatic data sync
   - Scheduled sync every 6 hours using node-cron

3. **Insights Dashboard**
   - **Overview Metrics**: Total customers, orders, revenue, avg order value
   - **Revenue Trends**: 30-day revenue and order trends with line charts
   - **Customer Analytics**: Customer growth tracking and top 5 customers by spend
   - **Product Performance**: Top 10 products by revenue
   - **Order Analysis**: Orders by date with filtering, financial status distribution
   - **Date Range Filtering**: Filter orders by custom date ranges
   - Beautiful visualizations using Recharts library

4. **Additional Features**
   - Webhook endpoints for real-time Shopify data sync
   - Connection testing before configuration save
   - One-click webhook setup
   - Responsive UI design
   - Error handling and loading states

## 📋 Tech Stack

- **Backend**: Node.js, Express.js
- **Frontend**: React.js, Recharts
- **Database**: MySQL with Prisma ORM
- **Authentication**: JWT (JSON Web Tokens), bcrypt
- **API Integration**: Shopify Admin API, Axios
- **Scheduling**: node-cron
- **Deployment**: Ready for Render (backend) + Vercel (frontend)

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client (React)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Auth Pages  │  │  Dashboard   │  │   Settings   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ HTTP/REST API
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Express.js Server                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Auth Routes  │  │Analytics API │  │ Shopify API  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Webhooks   │  │ Sync Service │  │  Scheduler   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ Prisma ORM
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      MySQL Database                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│  │ Tenants  │ │Customers │ │ Orders   │ │ Products │       │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘       │
│  ┌──────────┐ ┌──────────┐                                  │
│  │OrderItems│ │  Events  │                                  │
│  └──────────┘ └──────────┘                                  │
└─────────────────────────────────────────────────────────────┘
                            ▲
                            │
                            │ Webhooks / API Calls
                            │
┌─────────────────────────────────────────────────────────────┐
│                     Shopify Store                            │
└─────────────────────────────────────────────────────────────┘
```

## 📊 Database Schema

### Tenants
- Multi-tenant support with unique email and store identification
- Secure password hashing
- Shopify credentials storage

### Customers
- Tenant-isolated customer data
- Total spend and order count tracking
- Shopify ID mapping for sync

### Orders
- Complete order details with financial/fulfillment status
- Customer relationship linking
- Order items with product references

### Products
- Product catalog with pricing and inventory
- Vendor and category tracking

### Custom Events
- Flexible event tracking (cart_abandoned, checkout_started)
- JSON metadata storage
- Customer email linking

## 🔧 Setup Instructions

### Prerequisites
- Node.js 16+ installed
- MySQL server running
- Shopify development store (free at https://partners.shopify.com)

### 1. Clone and Install

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
cd ..
```

### 2. Database Setup

```bash
# Create MySQL database
mysql -u root -p
CREATE DATABASE shopify_insights;
exit;

# Copy environment file
cp .env.example .env

# Edit .env and update:
DATABASE_URL="mysql://user:password@localhost:3306/shopify_insights"
JWT_SECRET="your_secure_random_secret_key"

# Run Prisma migrations
npm run prisma:generate
npm run prisma:migrate
```

### 3. Shopify Store Setup

1. Create a free Shopify development store at https://partners.shopify.com
2. Add dummy products, customers, and orders
3. Create a custom app:
   - Go to Settings → Apps and sales channels → Develop apps
   - Click "Create an app"
   - Configure Admin API scopes: `read_products`, `read_orders`, `read_customers`, `read_inventory`
   - Install the app and reveal the Admin API access token

### 4. Run the Application

```bash
# Development mode (runs both backend and frontend)
npm run dev:all

# Or run separately:
# Terminal 1 - Backend
npm run dev

# Terminal 2 - Frontend
npm run client
```

Access the application at `http://localhost:3000`

### 5. Configure Shopify Integration

1. Register a new account on the platform
2. Go to Settings
3. Enter your Shopify domain (e.g., `yourstore.myshopify.com`)
4. Enter your Admin API access token
5. Click "Test Connection" to verify
6. Save configuration
7. Click "Setup Webhooks" for real-time sync
8. Return to Dashboard and click "Sync Shopify Data"

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new tenant
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/shopify-config` - Update Shopify credentials

### Shopify Integration
- `POST /api/shopify/sync` - Manual data sync
- `POST /api/shopify/test-connection` - Test Shopify credentials
- `POST /api/shopify/setup-webhooks` - Setup Shopify webhooks

### Analytics
- `GET /api/analytics/overview` - Dashboard overview stats
- `GET /api/analytics/top-customers?limit=5` - Top customers by spend
- `GET /api/analytics/orders-by-date?startDate=&endDate=` - Orders with date filter
- `GET /api/analytics/revenue-trend?days=30` - Revenue trend data
- `GET /api/analytics/product-performance` - Product sales analytics
- `GET /api/analytics/customer-growth?days=30` - Customer acquisition trend
- `GET /api/analytics/custom-events?eventType=` - Custom events data
- `GET /api/analytics/order-status` - Order status distribution

### Webhooks
- `POST /api/webhooks/orders-create` - New order webhook
- `POST /api/webhooks/orders-updated` - Order update webhook
- `POST /api/webhooks/customers-create` - New customer webhook
- `POST /api/webhooks/customers-update` - Customer update webhook
- `POST /api/webhooks/products-create` - New product webhook
- `POST /api/webhooks/products-update` - Product update webhook
- `POST /api/webhooks/checkouts-create` - Checkout event webhook

## 🚀 Deployment

### Backend Deployment (Render)

1. Create account at https://render.com
2. Create new Web Service
3. Connect your GitHub repository
4. Configure:
   - **Build Command**: `npm install && npm run prisma:generate`
   - **Start Command**: `npm start`
   - **Environment Variables**:
     ```
     DATABASE_URL=your_mysql_connection_string
     JWT_SECRET=your_secret_key
     SHOPIFY_WEBHOOK_SECRET=your_webhook_secret
     FRONTEND_URL=https://your-frontend.vercel.app
     ```
5. Deploy!

### Frontend Deployment (Vercel)

1. Create account at https://vercel.com
2. Import your repository
3. Set root directory to `client`
4. Add environment variable:
   ```
   REACT_APP_API_URL=https://your-backend.onrender.com/api
   ```
5. Deploy!

### Database (PlanetScale / Railway / AWS RDS)

For production, use a managed MySQL service:
- **PlanetScale**: Free tier, great for development
- **Railway**: Easy MySQL deployment
- **AWS RDS**: Enterprise-grade

## 🎯 Assumptions Made

1. **Shopify Access**: Users have access to Shopify Admin API with necessary scopes
2. **Data Volume**: Designed for small to medium-sized stores (< 100k orders)
3. **Sync Frequency**: 6-hour automatic sync is sufficient; webhooks handle real-time updates
4. **Authentication**: Email/password authentication is sufficient (no OAuth)
5. **Currency**: All monetary values in USD
6. **Single Store per Tenant**: Each tenant manages one Shopify store
7. **Development Store**: Testing done with Shopify development stores

## 🔐 Security Considerations

- ✅ Password hashing with bcrypt (10 rounds)
- ✅ JWT token authentication with 7-day expiry
- ✅ Environment variable protection for secrets
- ✅ SQL injection prevention via Prisma ORM
- ✅ CORS configuration for allowed origins
- ⚠️ Webhook signature verification (disabled for development, enable in production)

## 📈 Next Steps for Production

### Performance Optimization
1. **Caching**: Implement Redis for analytics caching
2. **Pagination**: Add pagination for large datasets
3. **Database Indexing**: Optimize complex queries
4. **CDN**: Use CDN for frontend assets

### Scalability
1. **Background Jobs**: Move sync to queue system (Bull/RabbitMQ)
2. **Load Balancing**: Multiple server instances
3. **Database Replication**: Read replicas for analytics
4. **Microservices**: Separate ingestion and analytics services

### Features
1. **Advanced Analytics**: Cohort analysis, RFM segmentation
2. **Email Notifications**: Alerts for important metrics
3. **Export Functionality**: CSV/PDF report exports
4. **Multi-Store Support**: Manage multiple stores per tenant
5. **Custom Dashboards**: User-configurable widgets
6. **Role-Based Access**: Team collaboration features

### Monitoring & Logging
1. **Application Monitoring**: New Relic, DataDog
2. **Error Tracking**: Sentry integration
3. **Logging**: Winston + CloudWatch
4. **Analytics**: Track user behavior

### Compliance
1. **GDPR**: Data deletion and export capabilities
2. **Data Encryption**: Encrypt sensitive data at rest
3. **Audit Logs**: Track all data access
4. **Backup Strategy**: Automated database backups

## 🐛 Known Limitations

1. **Single Page Dashboard**: All widgets on one page (could be split)
2. **No Real-time Updates**: Charts refresh on manual sync/page reload
3. **Limited Error Recovery**: Failed webhook processing not retried
4. **No Multi-currency Support**: All amounts in default currency
5. **Basic Filtering**: Limited advanced filtering options

## 📝 License

This project is created for the Xeno FDE Internship Assignment 2025.

## 👨‍💻 Developer

Developed as part of the Xeno FDE Internship application process.

---

**Note**: This is a demonstration project showcasing multi-tenant SaaS architecture, API integrations, and data analytics capabilities.
