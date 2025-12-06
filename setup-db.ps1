# Quick Database Setup Script
# Update the password in the DATABASE_URL below if needed

Write-Host "🔧 Setting up MySQL Database..." -ForegroundColor Cyan

# Read current .env to check MySQL password
$envContent = Get-Content .env -Raw
if ($envContent -match 'DATABASE_URL="mysql://root:([^@]+)@') {
    $dbPassword = $matches[1]
    Write-Host "Current MySQL password in .env: $dbPassword" -ForegroundColor Yellow
    Write-Host ""
    $useThis = Read-Host "Is this your MySQL root password? (Y/N)"
    
    if ($useThis -eq "N" -or $useThis -eq "n") {
        $newPassword = Read-Host "Enter your MySQL root password" -AsSecureString
        $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($newPassword))
        
        # Update .env file
        $envContent = $envContent -replace 'DATABASE_URL="mysql://root:[^@]+@', "DATABASE_URL=`"mysql://root:$plainPassword@"
        $envContent | Set-Content .env
        Write-Host "✓ Updated .env file with new password" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "Creating database 'shopify_insights'..." -ForegroundColor Yellow
Write-Host ""
Write-Host "Please run this SQL command in MySQL:" -ForegroundColor Cyan
Write-Host "  CREATE DATABASE IF NOT EXISTS shopify_insights;" -ForegroundColor White
Write-Host ""
Write-Host "Options to run the command:" -ForegroundColor Yellow
Write-Host "1. Open MySQL Workbench and run the command" -ForegroundColor White
Write-Host "2. Use command: mysql -u root -p" -ForegroundColor White
Write-Host "   Then type: CREATE DATABASE IF NOT EXISTS shopify_insights;" -ForegroundColor White
Write-Host ""

$ready = Read-Host "Have you created the database? (Y/N)"

if ($ready -eq "Y" -or $ready -eq "y") {
    Write-Host ""
    Write-Host "Running Prisma migrations..." -ForegroundColor Yellow
    npm run prisma:migrate
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✓ Database setup complete!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Testing database connection..." -ForegroundColor Yellow
        npm run test-db
    } else {
        Write-Host ""
        Write-Host "✗ Migration failed!" -ForegroundColor Red
        Write-Host "Please check your MySQL credentials in .env file" -ForegroundColor Yellow
    }
} else {
    Write-Host ""
    Write-Host "Please create the database first, then run this script again" -ForegroundColor Yellow
}
