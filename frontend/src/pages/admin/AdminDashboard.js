import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ShoppingBag, Users, DollarSign, Clock, TrendingUp, Package, Calendar, Store, ChefHat, History, Box, Settings } from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminDashboard = () => {
  const { user, token, loading: authLoading } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [revenueData, setRevenueData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token && (user?.role === 'admin' || user?.role === 'manager')) {
      fetchData();
    }
  }, [token, user]);

  const fetchData = async () => {
    try {
      const [statsRes, ordersRes, revenueRes] = await Promise.all([
        axios.get(`${API}/admin/stats`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/admin/recent-orders`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/admin/revenue-chart`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setStats(statsRes.data);
      setRecentOrders(ordersRes.data);
      setRevenueData(revenueRes.data.map(r => ({ date: r._id?.substring(5) || '', revenue: r.revenue, orders: r.count })));
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="text-lg">Loading...</div></div>;
  if (!user) return <Navigate to="/auth" />;
  if (user.role !== 'admin' && user.role !== 'manager') return <Navigate to="/" />;

  const statCards = stats ? [
    { icon: DollarSign, label: 'Total Revenue', value: `₹${stats.total_revenue.toLocaleString()}`, color: 'bg-green-100 text-green-700' },
    { icon: ShoppingBag, label: 'Total Orders', value: stats.total_orders, color: 'bg-blue-100 text-blue-700' },
    { icon: Clock, label: 'Pending Orders', value: stats.pending_orders, color: 'bg-yellow-100 text-yellow-700' },
    { icon: Users, label: 'Total Customers', value: stats.total_users, color: 'bg-purple-100 text-purple-700' },
    { icon: TrendingUp, label: "Today's Orders", value: stats.today_orders, color: 'bg-orange-100 text-orange-700' },
    { icon: Package, label: 'Active Subscriptions', value: stats.active_subscriptions, color: 'bg-pink-100 text-pink-700' },
    { icon: Calendar, label: 'Pending Catering', value: stats.pending_catering, color: 'bg-indigo-100 text-indigo-700' },
    { icon: Store, label: 'Franchise Applications', value: stats.pending_franchise, color: 'bg-red-100 text-red-700' },
  ] : [];

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8" data-testid="admin-dashboard">
      <div className="bg-white border-b py-6 px-4 mb-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold" style={{fontFamily: 'Cabinet Grotesk'}}>Admin Dashboard</h1>
          <p className="text-gray-600">Welcome back, {user.name}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {loading ? (
            [1,2,3,4,5,6,7,8].map(i => (
              <div key={i} className="card p-4">
                <div className="skeleton h-12 w-12 rounded-full mb-3"></div>
                <div className="skeleton h-6 w-1/2 mb-2"></div>
                <div className="skeleton h-4 w-3/4"></div>
              </div>
            ))
          ) : (
            statCards.map((card, idx) => (
              <motion.div
                key={idx}
                className="card p-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                data-testid={`stat-card-${idx}`}
              >
                <div className={`inline-flex p-3 rounded-xl mb-3 ${card.color}`}>
                  <card.icon size={24} />
                </div>
                <div className="text-2xl font-bold mb-1">{card.value}</div>
                <div className="text-sm text-gray-600">{card.label}</div>
              </motion.div>
            ))
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="card p-6">
            <h3 className="font-bold text-lg mb-4">Revenue (Last 7 Days)</h3>
            {revenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="revenue" stroke="#EA580C" strokeWidth={3} dot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-gray-500">No data available</div>
            )}
          </div>

          <div className="card p-6">
            <h3 className="font-bold text-lg mb-4">Orders (Last 7 Days)</h3>
            {revenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="orders" fill="#14532D" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-gray-500">No data available</div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <Link to="/admin/kitchen" className="card p-6 hover:shadow-xl transition bg-gradient-to-br from-orange-500 to-orange-600 text-white" data-testid="kitchen-link">
            <ChefHat className="mb-3" size={32} />
            <h3 className="font-bold text-lg mb-1">Kitchen Display</h3>
            <p className="text-sm opacity-90">Live order workflow</p>
          </Link>
          <Link to="/admin/orders" className="card p-6 hover:shadow-xl transition" data-testid="orders-link">
            <ShoppingBag className="text-primary mb-3" size={32} />
            <h3 className="font-bold text-lg mb-1">Manage Orders</h3>
            <p className="text-sm text-gray-600">All active orders</p>
          </Link>
          <Link to="/admin/history" className="card p-6 hover:shadow-xl transition" data-testid="history-link">
            <History className="text-primary mb-3" size={32} />
            <h3 className="font-bold text-lg mb-1">Order History</h3>
            <p className="text-sm text-gray-600">Past orders with date filter</p>
          </Link>
          <Link to="/admin/plans" className="card p-6 hover:shadow-xl transition" data-testid="plans-link">
            <Box className="text-primary mb-3" size={32} />
            <h3 className="font-bold text-lg mb-1">Subscription Plans</h3>
            <p className="text-sm text-gray-600">Manage meal plans</p>
          </Link>
          <Link to="/admin/catering" className="card p-6 hover:shadow-xl transition" data-testid="catering-admin-link">
            <Calendar className="text-primary mb-3" size={32} />
            <h3 className="font-bold text-lg mb-1">Catering Requests</h3>
            <p className="text-sm text-gray-600">Review and respond</p>
          </Link>
          <Link to="/admin/franchise" className="card p-6 hover:shadow-xl transition" data-testid="franchise-admin-link">
            <Store className="text-primary mb-3" size={32} />
            <h3 className="font-bold text-lg mb-1">Franchise Pipeline</h3>
            <p className="text-sm text-gray-600">Manage applications</p>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <Link to="/admin/settings" className="card p-6 hover:shadow-xl transition" data-testid="settings-link">
            <Settings className="text-primary mb-3" size={32} />
            <h3 className="font-bold text-lg mb-1">Business Settings</h3>
            <p className="text-sm text-gray-600">GSTIN, invoice details, GST rate</p>
          </Link>
          <Link to="/admin/notifications" className="card p-6 hover:shadow-xl transition" data-testid="notifications-link">
            <Calendar className="text-primary mb-3" size={32} />
            <h3 className="font-bold text-lg mb-1">All Notifications</h3>
            <p className="text-sm text-gray-600">View activity feed</p>
          </Link>
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-lg mb-4">Recent Orders</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 text-sm font-semibold text-gray-600">Order ID</th>
                  <th className="text-left py-3 text-sm font-semibold text-gray-600">Date</th>
                  <th className="text-left py-3 text-sm font-semibold text-gray-600">Items</th>
                  <th className="text-left py-3 text-sm font-semibold text-gray-600">Total</th>
                  <th className="text-left py-3 text-sm font-semibold text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.slice(0, 10).map(order => (
                  <tr key={order.id} className="border-b hover:bg-gray-50">
                    <td className="py-3 text-sm font-medium">{order.id.substring(0, 8)}...</td>
                    <td className="py-3 text-sm text-gray-600">{new Date(order.created_at).toLocaleDateString()}</td>
                    <td className="py-3 text-sm text-gray-600">{order.items.length} items</td>
                    <td className="py-3 text-sm font-bold">₹{order.total}</td>
                    <td className="py-3">
                      <span className={`badge ${
                        order.status === 'delivered' ? 'badge-veg' :
                        order.status === 'pending' ? 'badge-bestseller' : 'badge-health'
                      }`}>{order.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {recentOrders.length === 0 && (
              <div className="text-center py-8 text-gray-500">No orders yet</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
