# 🚀 QUICK START - Run on Localhost

## ✅ Prerequisites Check
- ✓ Node.js installed
- ✓ MySQL installed and running  
- ✓ Backend dependencies installed

## 📝 Complete Setup in 6 Steps

### Step 1: Update MySQL Password in .env

Open `.env` file and update line 6:
```env
DATABASE_URL="mysql://root:YOUR_ACTUAL_PASSWORD@localhost:3306/shopify_insights"
```
Replace `password` with your actual MySQL root password.

### Step 2: Create MySQL Database

**Option A - MySQL Workbench/phpMyAdmin:**
1. Open MySQL Workbench or phpMyAdmin
2. Run this SQL command:
```sql
CREATE DATABASE shopify_insights;
```

**Option B - Command Line:**
```powershell
mysql -u root -p
# Enter your password when prompted
# Then run:
CREATE DATABASE shopify_insights;
exit;
```

### Step 3: Run Database Migrations

```powershell
npm run prisma:migrate
```

When prompted for migration name, type: `init` and press Enter

You should see: ✓ Database migration completed successfully

### Step 4: Test Database Connection

```powershell
npm run test-db
```

You should see: ✅ Database connected successfully!

### Step 5: Install Frontend Dependencies (if not done)

```powershell
cd client
npm install
cd ..
```

### Step 6: Start the Application

```powershell
npm run dev:all
```

This will start:
- Backend on `http://localhost:5000`
- Frontend on `http://localhost:3000`

Browser should automatically open to `http://localhost:3000`

---

## 🎯 Using the Application

### 1. Register Account
- Click "Register"
- Fill in:
  - Email: `test@example.com`
  - Password: `password123`
  - Store Name: `My Test Store`
  - Shopify Domain: (leave empty for now)
- Click "Register"

### 2. Configure Shopify (Optional - for real data)

If you have a Shopify store:
1. Go to "Settings" in the app
2. Enter:
   - Shopify Domain: `yourstore.myshopify.com`
   - Access Token: Your Shopify Admin API token
3. Click "Test Connection"
4. Click "Save Configuration"
5. Click "Setup Webhooks"
6. Go to Dashboard → Click "Sync Shopify Data"

### 3. View Dashboard
- Navigate to Dashboard
- You'll see analytics widgets
- If no data, sync with Shopify or wait for webhook data

---

## 🐛 Troubleshooting

### Port Already in Use

**Backend (Port 5000):**
```powershell
netstat -ano | findstr :5000
taskkill /PID <PID_NUMBER> /F
```

**Frontend (Port 3000):**
```powershell
netstat -ano | findstr :3000
taskkill /PID <PID_NUMBER> /F
```

### MySQL Connection Failed

1. Check if MySQL is running:
```powershell
Get-Service MySQL*
```

2. Start MySQL if stopped:
```powershell
Start-Service MySQL80  # or your MySQL service name
```

3. Verify password in `.env` file is correct

4. Test connection:
```powershell
mysql -u root -p
```

### Prisma Migration Failed

**Reset and retry:**
```powershell
# Drop database
mysql -u root -p
DROP DATABASE shopify_insights;
CREATE DATABASE shopify_insights;
exit;

# Run migration again
npm run prisma:migrate
```

### Frontend Not Starting

```powershell
cd client
rm -r node_modules
npm install
npm start
```

---

## 🎨 Application Features

✅ **Authentication**
- Email/Password registration
- JWT token-based authentication
- Protected routes

✅ **Dashboard**
- Total Customers, Orders, Revenue
- Average Order Value
- Revenue Trend Chart (30 days)
- Customer Growth Chart
- Top 5 Customers by Spend
- Top 10 Products by Revenue
- Recent Orders with Date Filtering
- Order Status Distribution

✅ **Shopify Integration**
- Connect Shopify store
- Sync customers, orders, products
- Real-time webhooks
- Scheduled sync (every 6 hours)

✅ **Settings**
- Update Shopify credentials
- Test connection
- Setup webhooks

---

## 📁 Project Structure

```
shopify-insights/
├── server.js              # Express server entry point
├── package.json           # Backend dependencies
├── .env                   # Environment variables
│
├── config/
│   └── database.js        # Prisma client setup
│
├── middleware/
│   └── auth.js            # JWT authentication middleware
│
├── routes/
│   ├── auth.js            # Authentication endpoints
│   ├── shopify.js         # Shopify integration endpoints
│   ├── analytics.js       # Analytics/Dashboard endpoints
│   └── webhooks.js        # Shopify webhook handlers
│
├── services/
│   ├── shopifyService.js  # Shopify API integration
│   ├── ingestionService.js # Data ingestion logic
│   └── syncService.js     # Scheduled sync service
│
├── prisma/
│   └── schema.prisma      # Database schema (MySQL)
│
└── client/                # React frontend
    ├── public/
    ├── src/
    │   ├── components/    # React components
    │   ├── api.js         # API client
    │   ├── App.js         # Main app component
    │   └── App.css        # Styles
    └── package.json       # Frontend dependencies
```

---

## 🚀 Next Steps

1. **Get Shopify Development Store:**
   - Visit https://partners.shopify.com
   - Create free account
   - Create development store
   - Add test data (products, customers, orders)

2. **Get Shopify API Credentials:**
   - In Shopify Admin → Settings → Apps and sales channels
   - Develop apps → Create an app
   - Configure API scopes
   - Get Admin API access token

3. **Test Full Integration:**
   - Add credentials in Settings
   - Sync data
   - View analytics

4. **Explore Features:**
   - Filter orders by date
   - View revenue trends
   - Check top customers
   - Monitor product performance

---

## 📞 Need Help?

- Check LOCAL_SETUP.md for detailed setup
- Check README.md for complete documentation
- Review code comments for implementation details

---

**Status:** ✅ Ready for localhost testing!

Run `npm run dev:all` and visit http://localhost:3000
