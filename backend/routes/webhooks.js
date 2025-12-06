const express = require('express');
const crypto = require('crypto');
const prisma = require('../config/database');

const router = express.Router();

// Verify Shopify webhook
function verifyWebhook(req) {
  const hmac = req.get('X-Shopify-Hmac-Sha256');
  const body = JSON.stringify(req.body);
  const hash = crypto
    .createHmac('sha256', process.env.SHOPIFY_WEBHOOK_SECRET || '')
    .update(body, 'utf8')
    .digest('base64');
  
  return hash === hmac;
}

// Middleware to verify webhook (disabled for development)
const webhookAuth = (req, res, next) => {
  // In production, uncomment this verification
  // if (!verifyWebhook(req)) {
  //   return res.status(401).json({ error: 'Unauthorized' });
  // }
  next();
};

// Orders created webhook
router.post('/orders-create', webhookAuth, async (req, res) => {
  try {
    const order = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');

    // Find tenant by shop domain
    const tenant = await prisma.tenant.findUnique({
      where: { shopifyDomain: shopDomain }
    });

    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    // Find or create customer
    let customerId = null;
    if (order.customer) {
      const customer = await prisma.customer.upsert({
        where: {
          tenantId_shopifyId: {
            tenantId: tenant.id,
            shopifyId: order.customer.id.toString()
          }
        },
        update: {
          email: order.customer.email,
          firstName: order.customer.first_name,
          lastName: order.customer.last_name,
          totalSpent: parseFloat(order.customer.total_spent || 0),
          ordersCount: order.customer.orders_count || 0
        },
        create: {
          tenantId: tenant.id,
          shopifyId: order.customer.id.toString(),
          email: order.customer.email,
          firstName: order.customer.first_name,
          lastName: order.customer.last_name,
          totalSpent: parseFloat(order.customer.total_spent || 0),
          ordersCount: order.customer.orders_count || 0
        }
      });
      customerId = customer.id;
    }

    // Create order
    const newOrder = await prisma.order.create({
      data: {
        tenantId: tenant.id,
        shopifyId: order.id.toString(),
        customerId,
        orderNumber: order.order_number?.toString(),
        totalPrice: parseFloat(order.total_price),
        subtotalPrice: parseFloat(order.subtotal_price || 0),
        totalTax: parseFloat(order.total_tax || 0),
        financialStatus: order.financial_status,
        fulfillmentStatus: order.fulfillment_status,
        orderDate: new Date(order.created_at)
      }
    });

    // Create order items
    if (order.line_items) {
      for (const item of order.line_items) {
        const product = await prisma.product.findFirst({
          where: {
            tenantId: tenant.id,
            shopifyId: item.product_id?.toString()
          }
        });

        await prisma.orderItem.create({
          data: {
            orderId: newOrder.id,
            productId: product?.id || null,
            quantity: item.quantity,
            price: parseFloat(item.price),
            title: item.title
          }
        });
      }
    }

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Orders webhook error:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

// Orders updated webhook
router.post('/orders-updated', webhookAuth, async (req, res) => {
  try {
    const order = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');

    const tenant = await prisma.tenant.findUnique({
      where: { shopifyDomain: shopDomain }
    });

    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    await prisma.order.update({
      where: {
        tenantId_shopifyId: {
          tenantId: tenant.id,
          shopifyId: order.id.toString()
        }
      },
      data: {
        totalPrice: parseFloat(order.total_price),
        financialStatus: order.financial_status,
        fulfillmentStatus: order.fulfillment_status
      }
    });

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Orders updated webhook error:', error);
    res.status(200).json({ received: true }); // Still return 200 to prevent retries
  }
});

// Customers created webhook
router.post('/customers-create', webhookAuth, async (req, res) => {
  try {
    const customer = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');

    const tenant = await prisma.tenant.findUnique({
      where: { shopifyDomain: shopDomain }
    });

    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    await prisma.customer.create({
      data: {
        tenantId: tenant.id,
        shopifyId: customer.id.toString(),
        email: customer.email,
        firstName: customer.first_name,
        lastName: customer.last_name,
        totalSpent: parseFloat(customer.total_spent || 0),
        ordersCount: customer.orders_count || 0
      }
    });

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Customers webhook error:', error);
    res.status(200).json({ received: true });
  }
});

// Customers updated webhook
router.post('/customers-update', webhookAuth, async (req, res) => {
  try {
    const customer = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');

    const tenant = await prisma.tenant.findUnique({
      where: { shopifyDomain: shopDomain }
    });

    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    await prisma.customer.update({
      where: {
        tenantId_shopifyId: {
          tenantId: tenant.id,
          shopifyId: customer.id.toString()
        }
      },
      data: {
        email: customer.email,
        firstName: customer.first_name,
        lastName: customer.last_name,
        totalSpent: parseFloat(customer.total_spent || 0),
        ordersCount: customer.orders_count || 0
      }
    });

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Customers update webhook error:', error);
    res.status(200).json({ received: true });
  }
});

// Products created webhook
router.post('/products-create', webhookAuth, async (req, res) => {
  try {
    const product = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');

    const tenant = await prisma.tenant.findUnique({
      where: { shopifyDomain: shopDomain }
    });

    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    const variant = product.variants?.[0];

    await prisma.product.create({
      data: {
        tenantId: tenant.id,
        shopifyId: product.id.toString(),
        title: product.title,
        vendor: product.vendor,
        productType: product.product_type,
        price: variant ? parseFloat(variant.price) : null,
        inventoryQty: variant ? variant.inventory_quantity : null
      }
    });

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Products webhook error:', error);
    res.status(200).json({ received: true });
  }
});

// Products updated webhook
router.post('/products-update', webhookAuth, async (req, res) => {
  try {
    const product = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');

    const tenant = await prisma.tenant.findUnique({
      where: { shopifyDomain: shopDomain }
    });

    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    const variant = product.variants?.[0];

    await prisma.product.update({
      where: {
        tenantId_shopifyId: {
          tenantId: tenant.id,
          shopifyId: product.id.toString()
        }
      },
      data: {
        title: product.title,
        vendor: product.vendor,
        productType: product.product_type,
        price: variant ? parseFloat(variant.price) : null,
        inventoryQty: variant ? variant.inventory_quantity : null
      }
    });

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Products update webhook error:', error);
    res.status(200).json({ received: true });
  }
});

// Checkouts created webhook (for abandoned cart tracking)
router.post('/checkouts-create', webhookAuth, async (req, res) => {
  try {
    const checkout = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');

    const tenant = await prisma.tenant.findUnique({
      where: { shopifyDomain: shopDomain }
    });

    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    // Create custom event for checkout started
    await prisma.customEvent.create({
      data: {
        tenantId: tenant.id,
        eventType: 'checkout_started',
        customerEmail: checkout.email,
        metadata: {
          checkoutId: checkout.id,
          totalPrice: checkout.total_price,
          lineItems: checkout.line_items
        },
        eventDate: new Date(checkout.created_at)
      }
    });

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Checkouts webhook error:', error);
    res.status(200).json({ received: true });
  }
});

module.exports = router;
