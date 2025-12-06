const prisma = require('../config/database');
const ShopifyService = require('./shopifyService');

class IngestionService {
  async ingestCustomers(tenantId, shopifyService) {
    try {
      const customers = await shopifyService.getCustomers();
      const results = [];

      for (const shopifyCustomer of customers) {
        const customerData = {
          tenantId,
          shopifyId: shopifyCustomer.id.toString(),
          email: shopifyCustomer.email,
          firstName: shopifyCustomer.first_name,
          lastName: shopifyCustomer.last_name,
          totalSpent: parseFloat(shopifyCustomer.total_spent || 0),
          ordersCount: shopifyCustomer.orders_count || 0
        };

        const customer = await prisma.customer.upsert({
          where: {
            tenantId_shopifyId: {
              tenantId,
              shopifyId: customerData.shopifyId
            }
          },
          update: customerData,
          create: customerData
        });

        results.push(customer);
      }

      return results;
    } catch (error) {
      console.error('Error ingesting customers:', error);
      throw error;
    }
  }

  async ingestProducts(tenantId, shopifyService) {
    try {
      const products = await shopifyService.getProducts();
      const results = [];

      for (const shopifyProduct of products) {
        const variant = shopifyProduct.variants?.[0];
        
        const productData = {
          tenantId,
          shopifyId: shopifyProduct.id.toString(),
          title: shopifyProduct.title,
          vendor: shopifyProduct.vendor,
          productType: shopifyProduct.product_type,
          price: variant ? parseFloat(variant.price) : null,
          inventoryQty: variant ? variant.inventory_quantity : null
        };

        const product = await prisma.product.upsert({
          where: {
            tenantId_shopifyId: {
              tenantId,
              shopifyId: productData.shopifyId
            }
          },
          update: productData,
          create: productData
        });

        results.push(product);
      }

      return results;
    } catch (error) {
      console.error('Error ingesting products:', error);
      throw error;
    }
  }

  async ingestOrders(tenantId, shopifyService) {
    try {
      const orders = await shopifyService.getOrders();
      const results = [];

      for (const shopifyOrder of orders) {
        // Find or create customer
        let customerId = null;
        if (shopifyOrder.customer) {
          const customer = await prisma.customer.findFirst({
            where: {
              tenantId,
              shopifyId: shopifyOrder.customer.id.toString()
            }
          });
          customerId = customer?.id || null;
        }

        const orderData = {
          tenantId,
          shopifyId: shopifyOrder.id.toString(),
          customerId,
          orderNumber: shopifyOrder.order_number?.toString(),
          totalPrice: parseFloat(shopifyOrder.total_price),
          subtotalPrice: parseFloat(shopifyOrder.subtotal_price || 0),
          totalTax: parseFloat(shopifyOrder.total_tax || 0),
          financialStatus: shopifyOrder.financial_status,
          fulfillmentStatus: shopifyOrder.fulfillment_status,
          orderDate: new Date(shopifyOrder.created_at)
        };

        const order = await prisma.order.upsert({
          where: {
            tenantId_shopifyId: {
              tenantId,
              shopifyId: orderData.shopifyId
            }
          },
          update: orderData,
          create: orderData
        });

        // Ingest order items
        if (shopifyOrder.line_items) {
          for (const item of shopifyOrder.line_items) {
            const product = await prisma.product.findFirst({
              where: {
                tenantId,
                shopifyId: item.product_id?.toString()
              }
            });

            await prisma.orderItem.upsert({
              where: {
                id: `${order.id}-${item.id}`
              },
              update: {
                quantity: item.quantity,
                price: parseFloat(item.price),
                title: item.title
              },
              create: {
                id: `${order.id}-${item.id}`,
                orderId: order.id,
                productId: product?.id || null,
                quantity: item.quantity,
                price: parseFloat(item.price),
                title: item.title
              }
            });
          }
        }

        results.push(order);
      }

      return results;
    } catch (error) {
      console.error('Error ingesting orders:', error);
      throw error;
    }
  }

  async ingestCheckouts(tenantId, shopifyService) {
    try {
      const checkouts = await shopifyService.getCheckouts();
      const results = [];

      for (const checkout of checkouts) {
        if (checkout.abandoned_checkout_url) {
          const eventData = {
            tenantId,
            eventType: 'cart_abandoned',
            customerId: null,
            customerEmail: checkout.email,
            metadata: {
              checkoutId: checkout.id,
              totalPrice: checkout.total_price,
              lineItems: checkout.line_items
            },
            eventDate: new Date(checkout.created_at)
          };

          const event = await prisma.customEvent.create({
            data: eventData
          });

          results.push(event);
        }
      }

      return results;
    } catch (error) {
      console.error('Error ingesting checkouts:', error);
      return [];
    }
  }

  async ingestAllData(tenantId, shopifyDomain, accessToken) {
    const shopifyService = new ShopifyService(shopifyDomain, accessToken);

    const results = {
      customers: await this.ingestCustomers(tenantId, shopifyService),
      products: await this.ingestProducts(tenantId, shopifyService),
      orders: await this.ingestOrders(tenantId, shopifyService),
      checkouts: await this.ingestCheckouts(tenantId, shopifyService)
    };

    return results;
  }
}

module.exports = new IngestionService();
