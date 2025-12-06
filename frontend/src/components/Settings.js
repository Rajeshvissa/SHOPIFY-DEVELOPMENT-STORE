import React, { useState, useEffect } from 'react';
import { authAPI, shopifyAPI } from '../api';

function Settings() {
  const [user, setUser] = useState(null);
  const [shopifyConfig, setShopifyConfig] = useState({
    shopifyDomain: '',
    accessToken: ''
  });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    fetchUserInfo();
  }, []);

  const fetchUserInfo = async () => {
    try {
      const response = await authAPI.getMe();
      setUser(response.data);
      setShopifyConfig({
        shopifyDomain: response.data.shopifyDomain || '',
        accessToken: ''
      });
    } catch (error) {
      console.error('Failed to fetch user info:', error);
    }
  };

  const handleChange = (e) => {
    setShopifyConfig({
      ...shopifyConfig,
      [e.target.name]: e.target.value
    });
  };

  const handleTestConnection = async () => {
    setMessage({ type: '', text: '' });
    setTesting(true);

    try {
      await shopifyAPI.testConnection(shopifyConfig);
      setMessage({
        type: 'success',
        text: 'Connection successful! You can now save your configuration.'
      });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Connection test failed. Please check your credentials.'
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    setLoading(true);

    try {
      await authAPI.updateShopifyConfig(shopifyConfig);
      setMessage({
        type: 'success',
        text: 'Shopify configuration updated successfully!'
      });
      await fetchUserInfo();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Failed to update configuration.'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSetupWebhooks = async () => {
    setMessage({ type: '', text: '' });
    setLoading(true);

    try {
      const response = await shopifyAPI.setupWebhooks();
      setMessage({
        type: 'success',
        text: `Webhooks setup completed! Created ${response.data.webhooks.length} webhooks.`
      });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Failed to setup webhooks.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h2>Settings</h2>

      {user && (
        <div className="sync-section">
          <h3>Store Information</h3>
          <p><strong>Store Name:</strong> {user.storeName}</p>
          <p><strong>Email:</strong> {user.email}</p>
          <p><strong>Member Since:</strong> {new Date(user.createdAt).toLocaleDateString()}</p>
        </div>
      )}

      <div className="sync-section">
        <h3>Shopify Configuration</h3>
        {message.text && (
          <div className={message.type === 'success' ? 'success-message' : 'error-message'}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleSaveConfig} className="config-form">
          <div className="form-group">
            <label>Shopify Domain *</label>
            <input
              type="text"
              name="shopifyDomain"
              value={shopifyConfig.shopifyDomain}
              onChange={handleChange}
              placeholder="mystore.myshopify.com"
              required
            />
            <small style={{ color: '#666', fontSize: '12px' }}>
              Your Shopify store domain (e.g., mystore.myshopify.com)
            </small>
          </div>

          <div className="form-group">
            <label>Access Token *</label>
            <input
              type="password"
              name="accessToken"
              value={shopifyConfig.accessToken}
              onChange={handleChange}
              placeholder="shpat_xxxxxxxxxxxx"
              required
            />
            <small style={{ color: '#666', fontSize: '12px' }}>
              Your Shopify Admin API access token
            </small>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={handleTestConnection}
              className="btn btn-secondary"
              disabled={testing || !shopifyConfig.shopifyDomain || !shopifyConfig.accessToken}
            >
              {testing ? 'Testing...' : 'Test Connection'}
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </form>
      </div>

      <div className="sync-section">
        <h3>Webhook Management</h3>
        <p>
          Setup webhooks to automatically sync your Shopify data in real-time.
          This will create webhooks for orders, customers, products, and checkout events.
        </p>
        <button
          onClick={handleSetupWebhooks}
          className="btn btn-success"
          disabled={loading || !user?.shopifyDomain || !user?.accessToken}
        >
          {loading ? 'Setting up...' : 'Setup Webhooks'}
        </button>
        {(!user?.shopifyDomain || !user?.accessToken) && (
          <p style={{ color: '#dc3545', marginTop: '10px', fontSize: '14px' }}>
            Please configure your Shopify credentials first
          </p>
        )}
      </div>

      <div className="sync-section">
        <h3>How to Get Your Shopify Credentials</h3>
        <ol style={{ lineHeight: '1.8', color: '#666' }}>
          <li>Log in to your Shopify admin panel</li>
          <li>Go to Settings → Apps and sales channels → Develop apps</li>
          <li>Click "Create an app" or select an existing app</li>
          <li>Configure Admin API scopes (read_products, read_orders, read_customers, read_inventory)</li>
          <li>Install the app and reveal the Admin API access token</li>
          <li>Copy your store domain and access token here</li>
        </ol>
      </div>
    </div>
  );
}

export default Settings;
