const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database with sample data...\n');

  // Create a test tenant
  console.log('Creating test tenant...');
  const hashedPassword = await bcrypt.hash('password123', 10);
  
  const tenant = await prisma.tenant.upsert({
    where: { email: 'test@example.com' },
    update: {},
    create: {
      email: 'test@example.com',
      password: hashedPassword,
      storeName: 'Demo Store',
      shopifyDomain: 'demo-store.myshopify.com',
      accessToken: 'demo_token_12345'
    }
  });
  console.log(`✓ Created tenant: ${tenant.email}\n`);

  // Create sample customers
  console.log('Creating sample customers...');
  const customers = [];
  const customerData = [
    { firstName: 'John', lastName: 'Doe', email: 'john.doe@example.com', totalSpent: 1250.50, ordersCount: 5 },
    { firstName: 'Jane', lastName: 'Smith', email: 'jane.smith@example.com', totalSpent: 2100.75, ordersCount: 8 },
    { firstName: 'Bob', lastName: 'Johnson', email: 'bob.johnson@example.com', totalSpent: 890.25, ordersCount: 3 },
    { firstName: 'Alice', lastName: 'Williams', email: 'alice.williams@example.com', totalSpent: 3200.00, ordersCount: 12 },
    { firstName: 'Charlie', lastName: 'Brown', email: 'charlie.brown@example.com', totalSpent: 1750.30, ordersCount: 6 },
    { firstName: 'Emma', lastName: 'Davis', email: 'emma.davis@example.com', totalSpent: 950.00, ordersCount: 4 },
    { firstName: 'Michael', lastName: 'Miller', email: 'michael.miller@example.com', totalSpent: 1500.80, ordersCount: 7 },
    { firstName: 'Sarah', lastName: 'Wilson', email: 'sarah.wilson@example.com', totalSpent: 2800.50, ordersCount: 10 }
  ];

  for (let i = 0; i < customerData.length; i++) {
    const customer = await prisma.customer.create({
      data: {
        tenantId: tenant.id,
        shopifyId: `cust_${1000 + i}`,
        ...customerData[i]
      }
    });
    customers.push(customer);
  }
  console.log(`✓ Created ${customers.length} customers\n`);

  // Create sample products
  console.log('Creating sample products...');
  const products = [];
  const productData = [
    { title: 'Premium Wireless Headphones', vendor: 'TechGear', productType: 'Electronics', price: 199.99, inventoryQty: 50 },
    { title: 'Smart Fitness Watch', vendor: 'FitTech', productType: 'Wearables', price: 149.99, inventoryQty: 100 },
    { title: 'Organic Cotton T-Shirt', vendor: 'EcoWear', productType: 'Clothing', price: 29.99, inventoryQty: 200 },
    { title: 'Bluetooth Speaker', vendor: 'SoundMax', productType: 'Electronics', price: 79.99, inventoryQty: 75 },
    { title: 'Yoga Mat Premium', vendor: 'FitLife', productType: 'Sports', price: 49.99, inventoryQty: 150 },
    { title: 'Coffee Maker Pro', vendor: 'HomeEssentials', productType: 'Appliances', price: 129.99, inventoryQty: 40 },
    { title: 'Running Shoes', vendor: 'SportMax', productType: 'Footwear', price: 89.99, inventoryQty: 120 },
    { title: 'Laptop Backpack', vendor: 'TravelGear', productType: 'Accessories', price: 59.99, inventoryQty: 80 },
    { title: 'Water Bottle Insulated', vendor: 'HydroLife', productType: 'Sports', price: 24.99, inventoryQty: 300 },
    { title: 'Gaming Mouse', vendor: 'GamePro', productType: 'Electronics', price: 69.99, inventoryQty: 90 }
  ];

  for (let i = 0; i < productData.length; i++) {
    const product = await prisma.product.create({
      data: {
        tenantId: tenant.id,
        shopifyId: `prod_${2000 + i}`,
        ...productData[i]
      }
    });
    products.push(product);
  }
  console.log(`✓ Created ${products.length} products\n`);

  // Create sample orders with order items
  console.log('Creating sample orders...');
  const orderStatuses = ['paid', 'pending', 'refunded', 'paid', 'paid'];
  const fulfillmentStatuses = ['fulfilled', 'unfulfilled', 'fulfilled', 'partial', 'fulfilled'];
  
  let orderCount = 0;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 30); // Start from 30 days ago

  for (let i = 0; i < 30; i++) {
    const ordersPerDay = Math.floor(Math.random() * 3) + 1; // 1-3 orders per day
    
    for (let j = 0; j < ordersPerDay; j++) {
      const customer = customers[Math.floor(Math.random() * customers.length)];
      const numItems = Math.floor(Math.random() * 3) + 1; // 1-3 items per order
      
      let totalPrice = 0;
      const orderItems = [];
      
      // Select random products for this order
      const selectedProducts = [];
      for (let k = 0; k < numItems; k++) {
        const product = products[Math.floor(Math.random() * products.length)];
        const quantity = Math.floor(Math.random() * 3) + 1;
        const price = product.price;
        
        selectedProducts.push({ product, quantity, price });
        totalPrice += price * quantity;
      }
      
      const orderDate = new Date(startDate);
      orderDate.setDate(orderDate.getDate() + i);
      
      const order = await prisma.order.create({
        data: {
          tenantId: tenant.id,
          shopifyId: `order_${3000 + orderCount}`,
          customerId: customer.id,
          orderNumber: `${1000 + orderCount}`,
          totalPrice: totalPrice,
          subtotalPrice: totalPrice * 0.9,
          totalTax: totalPrice * 0.1,
          financialStatus: orderStatuses[Math.floor(Math.random() * orderStatuses.length)],
          fulfillmentStatus: fulfillmentStatuses[Math.floor(Math.random() * fulfillmentStatuses.length)],
          orderDate: orderDate
        }
      });
      
      // Create order items
      for (const { product, quantity, price } of selectedProducts) {
        await prisma.orderItem.create({
          data: {
            orderId: order.id,
            productId: product.id,
            quantity: quantity,
            price: price,
            title: product.title
          }
        });
      }
      
      orderCount++;
    }
  }
  console.log(`✓ Created ${orderCount} orders with items\n`);

  // Create custom events
  console.log('Creating custom events...');
  const eventTypes = ['cart_abandoned', 'checkout_started', 'cart_abandoned', 'checkout_started'];
  
  for (let i = 0; i < 15; i++) {
    const eventDate = new Date();
    eventDate.setDate(eventDate.getDate() - Math.floor(Math.random() * 30));
    
    await prisma.customEvent.create({
      data: {
        tenantId: tenant.id,
        eventType: eventTypes[Math.floor(Math.random() * eventTypes.length)],
        customerEmail: customers[Math.floor(Math.random() * customers.length)].email,
        metadata: {
          cartValue: Math.floor(Math.random() * 200) + 50,
          items: Math.floor(Math.random() * 5) + 1
        },
        eventDate: eventDate
      }
    });
  }
  console.log(`✓ Created 15 custom events\n`);

  console.log('✅ Database seeding completed successfully!\n');
  console.log('📊 Summary:');
  console.log(`   - Tenants: 1`);
  console.log(`   - Customers: ${customers.length}`);
  console.log(`   - Products: ${products.length}`);
  console.log(`   - Orders: ${orderCount}`);
  console.log(`   - Custom Events: 15\n`);
  console.log('🔐 Test Account Credentials:');
  console.log(`   Email: test@example.com`);
  console.log(`   Password: password123\n`);
  console.log('🌐 Login at: http://localhost:3000');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
