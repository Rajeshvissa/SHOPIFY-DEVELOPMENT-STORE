const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Register/Onboard new tenant
router.post('/register', async (req, res) => {
  try {
    const { email, password, storeName, shopifyDomain } = req.body;

    // Validate input
    if (!email || !password || !storeName) {
      return res.status(400).json({ error: 'Email, password, and store name are required' });
    }

    // Check if tenant already exists
    const existingTenant = await prisma.tenant.findUnique({
      where: { email }
    });

    if (existingTenant) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create tenant
    const tenant = await prisma.tenant.create({
      data: {
        email,
        password: hashedPassword,
        storeName,
        shopifyDomain: shopifyDomain || null
      }
    });

    // Generate JWT token
    const token = jwt.sign(
      { tenantId: tenant.id, email: tenant.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Tenant registered successfully',
      token,
      tenant: {
        id: tenant.id,
        email: tenant.email,
        storeName: tenant.storeName,
        shopifyDomain: tenant.shopifyDomain
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Failed to register tenant' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find tenant
    const tenant = await prisma.tenant.findUnique({
      where: { email }
    });

    if (!tenant) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, tenant.password);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { tenantId: tenant.id, email: tenant.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      tenant: {
        id: tenant.id,
        email: tenant.email,
        storeName: tenant.storeName,
        shopifyDomain: tenant.shopifyDomain
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Failed to login' });
  }
});

// Get current tenant info
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: req.tenantId },
      select: {
        id: true,
        email: true,
        storeName: true,
        shopifyDomain: true,
        createdAt: true
      }
    });

    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    res.json(tenant);
  } catch (error) {
    console.error('Get tenant error:', error);
    res.status(500).json({ error: 'Failed to get tenant info' });
  }
});

// Update Shopify credentials
router.put('/shopify-config', authMiddleware, async (req, res) => {
  try {
    const { shopifyDomain, accessToken } = req.body;

    const tenant = await prisma.tenant.update({
      where: { id: req.tenantId },
      data: {
        shopifyDomain,
        accessToken
      },
      select: {
        id: true,
        email: true,
        storeName: true,
        shopifyDomain: true
      }
    });

    res.json({
      message: 'Shopify configuration updated',
      tenant
    });
  } catch (error) {
    console.error('Update config error:', error);
    res.status(500).json({ error: 'Failed to update Shopify configuration' });
  }
});

module.exports = router;
