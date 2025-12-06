const axios = require('axios');

class ShopifyService {
  constructor(shopDomain, accessToken) {
    this.shopDomain = shopDomain;
    this.accessToken = accessToken;
    this.apiVersion = '2024-01';
    this.baseURL = `https://${shopDomain}/admin/api/${this.apiVersion}`;
  }

  async makeRequest(endpoint, method = 'GET', data = null) {
    try {
      const config = {
        method,
        url: `${this.baseURL}${endpoint}`,
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json'
        }
      };

      if (data) {
        config.data = data;
      }

      const response = await axios(config);
      return response.data;
    } catch (error) {
      console.error(`Shopify API Error (${endpoint}):`, error.response?.data || error.message);
      throw error;
    }
  }

  async getCustomers(limit = 250, sinceId = null) {
    let endpoint = `/customers.json?limit=${limit}`;
    if (sinceId) {
      endpoint += `&since_id=${sinceId}`;
    }
    const data = await this.makeRequest(endpoint);
    return data.customers || [];
  }

  async getOrders(limit = 250, sinceId = null, status = 'any') {
    let endpoint = `/orders.json?limit=${limit}&status=${status}`;
    if (sinceId) {
      endpoint += `&since_id=${sinceId}`;
    }
    const data = await this.makeRequest(endpoint);
    return data.orders || [];
  }

  async getProducts(limit = 250, sinceId = null) {
    let endpoint = `/products.json?limit=${limit}`;
    if (sinceId) {
      endpoint += `&since_id=${sinceId}`;
    }
    const data = await this.makeRequest(endpoint);
    return data.products || [];
  }

  async getCheckouts(limit = 250, sinceId = null) {
    let endpoint = `/checkouts.json?limit=${limit}`;
    if (sinceId) {
      endpoint += `&since_id=${sinceId}`;
    }
    try {
      const data = await this.makeRequest(endpoint);
      return data.checkouts || [];
    } catch (error) {
      // Checkouts endpoint might not be available for all plans
      console.log('Checkouts endpoint not available');
      return [];
    }
  }

  async createWebhook(topic, address) {
    const data = await this.makeRequest('/webhooks.json', 'POST', {
      webhook: {
        topic,
        address,
        format: 'json'
      }
    });
    return data.webhook;
  }

  async getWebhooks() {
    const data = await this.makeRequest('/webhooks.json');
    return data.webhooks || [];
  }
}

module.exports = ShopifyService;
