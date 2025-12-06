import React, { useState, useEffect } from 'react';
import { analyticsAPI, shopifyAPI } from '../api';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [topCustomers, setTopCustomers] = useState([]);
  const [revenueTrend, setRevenueTrend] = useState([]);
  const [productPerformance, setProductPerformance] = useState([]);
  const [customerGrowth, setCustomerGrowth] = useState([]);
  const [orderStatus, setOrderStatus] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });

  const COLORS = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#43e97b', '#fa709a'];

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchOverview(),
        fetchTopCustomers(),
        fetchRevenueTrend(),
        fetchProductPerformance(),
        fetchCustomerGrowth(),
        fetchOrderStatus(),
        fetchOrders()
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOverview = async () => {
    try {
      const response = await analyticsAPI.getOverview();
      setOverview(response.data);
    } catch (error) {
      console.error('Error fetching overview:', error);
    }
  };

  const fetchTopCustomers = async () => {
    try {
      const response = await analyticsAPI.getTopCustomers(5);
      setTopCustomers(response.data);
    } catch (error) {
      console.error('Error fetching top customers:', error);
    }
  };

  const fetchRevenueTrend = async () => {
    try {
      const response = await analyticsAPI.getRevenueTrend(30);
      setRevenueTrend(response.data);
    } catch (error) {
      console.error('Error fetching revenue trend:', error);
    }
  };

  const fetchProductPerformance = async () => {
    try {
      const response = await analyticsAPI.getProductPerformance();
      setProductPerformance(response.data);
    } catch (error) {
      console.error('Error fetching product performance:', error);
    }
  };

  const fetchCustomerGrowth = async () => {
    try {
      const response = await analyticsAPI.getCustomerGrowth(30);
      setCustomerGrowth(response.data);
    } catch (error) {
      console.error('Error fetching customer growth:', error);
    }
  };

  const fetchOrderStatus = async () => {
    try {
      const response = await analyticsAPI.getOrderStatus();
      setOrderStatus(response.data);
    } catch (error) {
      console.error('Error fetching order status:', error);
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await analyticsAPI.getOrdersByDate(
        dateRange.startDate,
        dateRange.endDate
      );
      setOrders(response.data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await shopifyAPI.sync();
      await fetchAllData();
      alert('Sync completed successfully!');
    } catch (error) {
      alert('Sync failed: ' + (error.response?.data?.error || error.message));
    } finally {
      setSyncing(false);
    }
  };

  const handleDateFilter = async () => {
    await fetchOrders();
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h2>Dashboard Overview</h2>
        <button 
          onClick={handleSync} 
          className="btn btn-success"
          disabled={syncing}
        >
          {syncing ? 'Syncing...' : '🔄 Sync Shopify Data'}
        </button>
      </div>

      {/* Overview Stats */}
      {overview && (
        <div className="dashboard-grid">
          <div className="stat-card">
            <h3>Total Customers</h3>
            <div className="stat-value">{overview.totalCustomers}</div>
            <div className="stat-label">All time</div>
          </div>
          <div className="stat-card">
            <h3>Total Orders</h3>
            <div className="stat-value">{overview.totalOrders}</div>
            <div className="stat-label">All time</div>
          </div>
          <div className="stat-card">
            <h3>Total Revenue</h3>
            <div className="stat-value">${overview.totalRevenue.toLocaleString()}</div>
            <div className="stat-label">All time</div>
          </div>
          <div className="stat-card">
            <h3>Avg Order Value</h3>
            <div className="stat-value">${overview.avgOrderValue.toFixed(2)}</div>
            <div className="stat-label">Per order</div>
          </div>
          <div className="stat-card">
            <h3>Total Products</h3>
            <div className="stat-value">{overview.totalProducts}</div>
            <div className="stat-label">In catalog</div>
          </div>
          <div className="stat-card">
            <h3>Recent Orders</h3>
            <div className="stat-value">{overview.recentOrders}</div>
            <div className="stat-label">Last 30 days</div>
          </div>
        </div>
      )}

      {/* Revenue Trend Chart */}
      {revenueTrend.length > 0 && (
        <div className="chart-card">
          <h3>📈 Revenue Trend (Last 30 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={revenueTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="revenue" stroke="#667eea" strokeWidth={2} />
              <Line type="monotone" dataKey="orders" stroke="#43e97b" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Customer Growth Chart */}
      {customerGrowth.length > 0 && (
        <div className="chart-card">
          <h3>👥 Customer Growth (Last 30 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={customerGrowth}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="newCustomers" fill="#764ba2" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Order Status Distribution */}
      {orderStatus && orderStatus.financialStatus.length > 0 && (
        <div className="chart-card">
          <h3>💳 Financial Status Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={orderStatus.financialStatus}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label
              >
                {orderStatus.financialStatus.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Top Customers Table */}
      {topCustomers.length > 0 && (
        <div className="table-container">
          <h3>🏆 Top 5 Customers by Spend</h3>
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Email</th>
                <th>Total Spent</th>
                <th>Orders</th>
              </tr>
            </thead>
            <tbody>
              {topCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td>{customer.firstName} {customer.lastName}</td>
                  <td>{customer.email}</td>
                  <td>${customer.totalSpent.toFixed(2)}</td>
                  <td>{customer.ordersCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Product Performance */}
      {productPerformance.length > 0 && (
        <div className="table-container">
          <h3>📦 Top 10 Products by Revenue</h3>
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Vendor</th>
                <th>Units Sold</th>
                <th>Total Revenue</th>
                <th>Orders</th>
              </tr>
            </thead>
            <tbody>
              {productPerformance.map((item, index) => (
                <tr key={index}>
                  <td>{item.product.title}</td>
                  <td>{item.product.vendor || 'N/A'}</td>
                  <td>{item.totalQuantity}</td>
                  <td>${item.totalRevenue.toLocaleString()}</td>
                  <td>{item.orderCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Orders Table with Date Filter */}
      <div className="table-container">
        <h3>📋 Recent Orders</h3>
        <div className="date-filter">
          <input
            type="date"
            value={dateRange.startDate}
            onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
          />
          <input
            type="date"
            value={dateRange.endDate}
            onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
          />
          <button onClick={handleDateFilter} className="btn btn-primary">
            Apply Filter
          </button>
        </div>
        {orders.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 20).map((order) => (
                <tr key={order.id}>
                  <td>#{order.orderNumber}</td>
                  <td>
                    {order.customer
                      ? `${order.customer.firstName} ${order.customer.lastName}`
                      : 'Guest'}
                  </td>
                  <td>{new Date(order.orderDate).toLocaleDateString()}</td>
                  <td>${order.totalPrice.toFixed(2)}</td>
                  <td>
                    <span className={`badge badge-${order.financialStatus === 'paid' ? 'success' : 'warning'}`}>
                      {order.financialStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <h3>No orders found</h3>
            <p>Sync your Shopify data to see orders here</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
