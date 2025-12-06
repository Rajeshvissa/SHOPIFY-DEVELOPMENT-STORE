const express = require('express');
const authMiddleware = require('../middleware/auth');
const ingestionService = require('../services/ingestionService');
const ShopifyService = require('../services/shopifyService');
const prisma = require('../config/database');

const router = express.Router();

// Sync Shopify data for current tenant
router.post('/sync', authMiddleware, async (req, res) => {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: req.tenantId }
    });

    if (!tenant) {
      return res.status(404).json({ 
        error: 'Tenant not found. Please log out and log in again.' 
      });
    }

    if (!tenant.shopifyDomain || !tenant.accessToken) {
      return res.status(400).json({ 
        error: 'Shopify credentials not configured. Please update your Shopify configuration first.' 
      });
    }

    const results = await ingestionService.ingestAllData(
      tenant.id,
      tenant.shopifyDomain,
      tenant.accessToken
    );

    res.json({
      message: 'Data sync completed successfully',
      results: {
        customers: results.customers.length,
        products: results.products.length,
        orders: results.orders.length,
        customEvents: results.checkouts.length
      }
    });
  } catch (error) {
    console.error('Sync error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      response: error.response?.data
    });
    res.status(500).json({ 
      error: 'Failed to sync Shopify data',
      details: error.message 
    });
  }
});

// Test Shopify connection
router.post('/test-connection', authMiddleware, async (req, res) => {
  try {
    const { shopifyDomain, accessToken } = req.body;

    if (!shopifyDomain || !accessToken) {
      return res.status(400).json({ 
        error: 'Shopify domain and access token are required' 
      });
    }

    const shopifyService = new ShopifyService(shopifyDomain, accessToken);
    
    // Try to fetch a small amount of data to test connection
    await shopifyService.getProducts(1);

    res.json({ 
      message: 'Connection successful',
      shopifyDomain 
    });
  } catch (error) {
    console.error('Connection test error:', error);
    res.status(500).json({ 
      error: 'Failed to connect to Shopify. Please check your credentials.' 
    });
  }
});

// Setup webhooks
router.post('/setup-webhooks', authMiddleware, async (req, res) => {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: req.tenantId }
    });

    if (!tenant.shopifyDomain || !tenant.accessToken) {
      return res.status(400).json({ 
        error: 'Shopify credentials not configured' 
      });
    }

    const shopifyService = new ShopifyService(tenant.shopifyDomain, tenant.accessToken);
    const webhookUrl = `${process.env.BACKEND_URL || 'https://your-app.com'}/api/webhooks`;

    const topics = [
      'orders/create',
      'orders/updated',
      'customers/create',
      'customers/update',
      'products/create',
      'products/update',
      'checkouts/create'
    ];

    const createdWebhooks = [];

    for (const topic of topics) {
      try {
        const webhook = await shopifyService.createWebhook(
          topic,
          `${webhookUrl}/${topic.replace('/', '-')}`
        );
        createdWebhooks.push(webhook);
      } catch (error) {
        console.error(`Failed to create webhook for ${topic}:`, error.message);
      }
    }

    res.json({
      message: 'Webhooks setup completed',
      webhooks: createdWebhooks
    });
  } catch (error) {
    console.error('Webhook setup error:', error);
    res.status(500).json({ error: 'Failed to setup webhooks' });
  }
});

module.exports = router;
