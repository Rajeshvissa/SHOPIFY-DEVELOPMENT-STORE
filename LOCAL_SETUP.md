# Shopify Data Ingestion & Insights Service - Local Setup Guide

## Quick Start Guide for Local Development

### Step 1: Install Dependencies

```powershell
# Install backend dependencies
npm install

# Install frontend dependencies (if client folder exists from create-react-app)
cd client
npm install
cd ..
```

### Step 2: Setup MySQL Database

```powershell
# Start MySQL server (if not running)
# Then create database:

# Option 1: Using MySQL Workbench or phpMyAdmin
# Create a database named 'shopify_insights'

# Option 2: Using command line
mysql -u root -p
# Then run: CREATE DATABASE shopify_insights;
# Then run: exit;
```

### Step 3: Configure Environment Variables

```powershell
# Copy the example env file
cp .env.example .env

# Edit .env file with your MySQL credentials:
# DATABASE_URL="mysql://root:your_password@localhost:3306/shopify_insights"
# JWT_SECRET="your_super_secret_jwt_key_change_this"
```

### Step 4: Setup Database Schema

```powershell
# Generate Prisma client
npm run prisma:generate

# Create database tables
npm run prisma:migrate
```

### Step 5: Start the Application

```powershell
# Option 1: Run both backend and frontend together
npm run dev:all

# Option 2: Run separately in two terminals
# Terminal 1 - Backend (port 5000)
npm run dev

# Terminal 2 - Frontend (port 3000)
cd client
npm start
```

### Step 6: Access the Application

Open your browser and go to: `http://localhost:3000`

### Step 7: Register and Configure

1. Click "Register" and create an account
2. After login, go to "Settings"
3. Enter your Shopify credentials:
   - Shopify Domain: `yourstore.myshopify.com`
   - Access Token: Your Shopify Admin API token
4. Click "Test Connection" to verify
5. Save configuration
6. Click "Setup Webhooks" (optional)
7. Go back to Dashboard and click "Sync Shopify Data"

## Troubleshooting

### MySQL Connection Issues
```powershell
# Check if MySQL is running
Get-Service MySQL*

# Start MySQL if not running
Start-Service MySQL80  # or your MySQL service name
```

### Port Already in Use
```powershell
# Find and kill process on port 5000
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Find and kill process on port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Prisma Migration Issues
```powershell
# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Or manually drop and recreate
mysql -u root -p
DROP DATABASE shopify_insights;
CREATE DATABASE shopify_insights;
exit;

# Then run migrations again
npm run prisma:migrate
```

## Testing Without Shopify Store

If you don't have a Shopify store yet:

1. Create a free Shopify Partners account: https://partners.shopify.com
2. Create a Development Store (it's free!)
3. Add dummy data:
   - Products: Add 5-10 test products
   - Customers: Add a few test customers
   - Orders: Create some test orders
4. Create a Custom App to get API credentials

## What to Expect

- **Backend**: Running on `http://localhost:5000`
- **Frontend**: Running on `http://localhost:3000`
- **Database**: MySQL on localhost:3306

## Available Scripts

- `npm run dev` - Start backend in development mode
- `npm run dev:all` - Start both backend and frontend
- `npm start` - Start backend in production mode
- `npm run client` - Start frontend only
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
