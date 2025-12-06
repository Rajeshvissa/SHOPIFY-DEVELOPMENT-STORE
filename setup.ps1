# Shopify Insights - Local Setup Script for Windows
# Run this script in PowerShell

Write-Host "================================" -ForegroundColor Cyan
Write-Host "Shopify Insights - Setup Script" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check Node.js
Write-Host "Step 1: Checking Node.js installation..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "✓ Node.js is installed: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js is not installed!" -ForegroundColor Red
    Write-Host "Please install Node.js from https://nodejs.org" -ForegroundColor Red
    exit
}

# Step 2: Check MySQL
Write-Host "`nStep 2: Checking MySQL installation..." -ForegroundColor Yellow
$mysqlService = Get-Service -Name "MySQL*" -ErrorAction SilentlyContinue
if ($mysqlService) {
    Write-Host "✓ MySQL service found: $($mysqlService.Name)" -ForegroundColor Green
    if ($mysqlService.Status -eq "Running") {
        Write-Host "✓ MySQL is running" -ForegroundColor Green
    } else {
        Write-Host "! MySQL is not running. Starting..." -ForegroundColor Yellow
        Start-Service $mysqlService.Name
        Write-Host "✓ MySQL started" -ForegroundColor Green
    }
} else {
    Write-Host "! MySQL service not found" -ForegroundColor Yellow
    Write-Host "Please ensure MySQL is installed and running" -ForegroundColor Yellow
    Write-Host "Download from: https://dev.mysql.com/downloads/mysql/" -ForegroundColor Yellow
}

# Step 3: Install Backend Dependencies
Write-Host "`nStep 3: Installing backend dependencies..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Backend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "✗ Failed to install backend dependencies" -ForegroundColor Red
    exit
}

# Step 4: Install Frontend Dependencies
Write-Host "`nStep 4: Installing frontend dependencies..." -ForegroundColor Yellow
if (Test-Path "client/package.json") {
    Set-Location client
    npm install
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ Frontend dependencies installed" -ForegroundColor Green
    } else {
        Write-Host "✗ Failed to install frontend dependencies" -ForegroundColor Red
        Set-Location ..
        exit
    }
    Set-Location ..
} else {
    Write-Host "! Client folder not found. Creating React app..." -ForegroundColor Yellow
    npx create-react-app client --template minimal
    Write-Host "✓ React app created" -ForegroundColor Green
}

# Step 5: Check Environment File
Write-Host "`nStep 5: Checking environment configuration..." -ForegroundColor Yellow
if (Test-Path ".env") {
    Write-Host "✓ .env file exists" -ForegroundColor Green
} else {
    Write-Host "! .env file not found. Please configure it manually." -ForegroundColor Yellow
    Write-Host "  Edit the .env file and update your MySQL credentials" -ForegroundColor Yellow
}

# Step 6: Generate Prisma Client
Write-Host "`nStep 6: Generating Prisma client..." -ForegroundColor Yellow
npm run prisma:generate
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Prisma client generated" -ForegroundColor Green
} else {
    Write-Host "✗ Failed to generate Prisma client" -ForegroundColor Red
    exit
}

# Step 7: Database Migration
Write-Host "`nStep 7: Setting up database..." -ForegroundColor Yellow
Write-Host "Before proceeding, make sure:" -ForegroundColor Cyan
Write-Host "  1. MySQL is running" -ForegroundColor Cyan
Write-Host "  2. Database 'shopify_insights' is created" -ForegroundColor Cyan
Write-Host "  3. .env file has correct DATABASE_URL" -ForegroundColor Cyan
Write-Host ""
$proceed = Read-Host "Proceed with migration? (Y/N)"
if ($proceed -eq "Y" -or $proceed -eq "y") {
    npm run prisma:migrate
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ Database migration completed" -ForegroundColor Green
    } else {
        Write-Host "! Migration failed. You can run it later with: npm run prisma:migrate" -ForegroundColor Yellow
    }
} else {
    Write-Host "Skipped migration. Run manually: npm run prisma:migrate" -ForegroundColor Yellow
}

# Summary
Write-Host "`n================================" -ForegroundColor Cyan
Write-Host "Setup Complete!" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "1. Update .env file with your MySQL credentials" -ForegroundColor White
Write-Host "2. Run: npm run test-db (to test database connection)" -ForegroundColor White
Write-Host "3. Run: npm run dev (to start backend server)" -ForegroundColor White
Write-Host "4. In another terminal, run: npm run client (to start frontend)" -ForegroundColor White
Write-Host "5. Open browser: http://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "Or run both together:" -ForegroundColor Yellow
Write-Host "npm run dev:all" -ForegroundColor Cyan
Write-Host ""
