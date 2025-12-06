const express = require('express');
const authMiddleware = require('../middleware/auth');
const prisma = require('../config/database');

const router = express.Router();

// Get dashboard overview
router.get('/overview', authMiddleware, async (req, res) => {
  try {
    const tenantId = req.tenantId;

    // Total customers
    const totalCustomers = await prisma.customer.count({
      where: { tenantId }
    });

    // Total orders
    const totalOrders = await prisma.order.count({
      where: { tenantId }
    });

    // Total revenue
    const revenueData = await prisma.order.aggregate({
      where: { tenantId },
      _sum: { totalPrice: true }
    });
    const totalRevenue = revenueData._sum.totalPrice || 0;

    // Average order value
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Total products
    const totalProducts = await prisma.product.count({
      where: { tenantId }
    });

    // Recent orders count (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentOrders = await prisma.order.count({
      where: {
        tenantId,
        orderDate: { gte: thirtyDaysAgo }
      }
    });

    // Custom events count
    const customEvents = await prisma.customEvent.count({
      where: { tenantId }
    });

    res.json({
      totalCustomers,
      totalOrders,
      totalRevenue: parseFloat(totalRevenue.toFixed(2)),
      avgOrderValue: parseFloat(avgOrderValue.toFixed(2)),
      totalProducts,
      recentOrders,
      customEvents
    });
  } catch (error) {
    console.error('Overview error:', error);
    res.status(500).json({ error: 'Failed to fetch overview data' });
  }
});

// Get top customers by spend
router.get('/top-customers', authMiddleware, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const limit = parseInt(req.query.limit) || 5;

    const topCustomers = await prisma.customer.findMany({
      where: { tenantId },
      orderBy: { totalSpent: 'desc' },
      take: limit,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        totalSpent: true,
        ordersCount: true
      }
    });

    res.json(topCustomers);
  } catch (error) {
    console.error('Top customers error:', error);
    res.status(500).json({ error: 'Failed to fetch top customers' });
  }
});

// Get orders by date range
router.get('/orders-by-date', authMiddleware, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const { startDate, endDate } = req.query;

    const whereClause = { tenantId };

    if (startDate && endDate) {
      whereClause.orderDate = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    const orders = await prisma.order.findMany({
      where: whereClause,
      orderBy: { orderDate: 'asc' },
      select: {
        id: true,
        orderNumber: true,
        totalPrice: true,
        orderDate: true,
        financialStatus: true,
        customer: {
          select: {
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    res.json(orders);
  } catch (error) {
    console.error('Orders by date error:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Get revenue trend (daily/weekly/monthly)
router.get('/revenue-trend', authMiddleware, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const { period = 'daily', days = 30 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const orders = await prisma.order.findMany({
      where: {
        tenantId,
        orderDate: { gte: startDate }
      },
      orderBy: { orderDate: 'asc' },
      select: {
        orderDate: true,
        totalPrice: true
      }
    });

    // Group by date
    const trendData = {};
    orders.forEach(order => {
      const date = order.orderDate.toISOString().split('T')[0];
      if (!trendData[date]) {
        trendData[date] = { date, revenue: 0, orders: 0 };
      }
      trendData[date].revenue += order.totalPrice;
      trendData[date].orders += 1;
    });

    const trend = Object.values(trendData).map(item => ({
      ...item,
      revenue: parseFloat(item.revenue.toFixed(2))
    }));

    res.json(trend);
  } catch (error) {
    console.error('Revenue trend error:', error);
    res.status(500).json({ error: 'Failed to fetch revenue trend' });
  }
});

// Get product performance
router.get('/product-performance', authMiddleware, async (req, res) => {
  try {
    const tenantId = req.tenantId;

    const productSales = await prisma.orderItem.groupBy({
      by: ['productId'],
      where: {
        order: { tenantId }
      },
      _sum: {
        quantity: true,
        price: true
      },
      _count: {
        id: true
      }
    });

    // Get product details
    const productIds = productSales
      .filter(ps => ps.productId)
      .map(ps => ps.productId);

    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds }
      },
      select: {
        id: true,
        title: true,
        vendor: true,
        price: true
      }
    });

    const productMap = {};
    products.forEach(p => {
      productMap[p.id] = p;
    });

    const performance = productSales
      .filter(ps => ps.productId && productMap[ps.productId])
      .map(ps => ({
        product: productMap[ps.productId],
        totalQuantity: ps._sum.quantity,
        totalRevenue: parseFloat((ps._sum.price * ps._sum.quantity).toFixed(2)),
        orderCount: ps._count.id
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 10);

    res.json(performance);
  } catch (error) {
    console.error('Product performance error:', error);
    res.status(500).json({ error: 'Failed to fetch product performance' });
  }
});

// Get customer growth trend
router.get('/customer-growth', authMiddleware, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const { days = 30 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const customers = await prisma.customer.findMany({
      where: {
        tenantId,
        createdAt: { gte: startDate }
      },
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true }
    });

    // Group by date
    const growthData = {};
    customers.forEach(customer => {
      const date = customer.createdAt.toISOString().split('T')[0];
      growthData[date] = (growthData[date] || 0) + 1;
    });

    const growth = Object.entries(growthData).map(([date, count]) => ({
      date,
      newCustomers: count
    }));

    res.json(growth);
  } catch (error) {
    console.error('Customer growth error:', error);
    res.status(500).json({ error: 'Failed to fetch customer growth' });
  }
});

// Get custom events analytics
router.get('/custom-events', authMiddleware, async (req, res) => {
  try {
    const tenantId = req.tenantId;
    const { eventType } = req.query;

    const whereClause = { tenantId };
    if (eventType) {
      whereClause.eventType = eventType;
    }

    const events = await prisma.customEvent.findMany({
      where: whereClause,
      orderBy: { eventDate: 'desc' },
      take: 100,
      select: {
        id: true,
        eventType: true,
        customerEmail: true,
        metadata: true,
        eventDate: true
      }
    });

    // Count by event type
    const eventCounts = await prisma.customEvent.groupBy({
      by: ['eventType'],
      where: { tenantId },
      _count: { id: true }
    });

    res.json({
      events,
      eventCounts: eventCounts.map(ec => ({
        eventType: ec.eventType,
        count: ec._count.id
      }))
    });
  } catch (error) {
    console.error('Custom events error:', error);
    res.status(500).json({ error: 'Failed to fetch custom events' });
  }
});

// Get order status distribution
router.get('/order-status', authMiddleware, async (req, res) => {
  try {
    const tenantId = req.tenantId;

    const financialStatus = await prisma.order.groupBy({
      by: ['financialStatus'],
      where: { tenantId },
      _count: { id: true }
    });

    const fulfillmentStatus = await prisma.order.groupBy({
      by: ['fulfillmentStatus'],
      where: { tenantId },
      _count: { id: true }
    });

    res.json({
      financialStatus: financialStatus.map(fs => ({
        status: fs.financialStatus,
        count: fs._count.id
      })),
      fulfillmentStatus: fulfillmentStatus.map(fs => ({
        status: fs.fulfillmentStatus || 'unfulfilled',
        count: fs._count.id
      }))
    });
  } catch (error) {
    console.error('Order status error:', error);
    res.status(500).json({ error: 'Failed to fetch order status' });
  }
});

module.exports = router;
