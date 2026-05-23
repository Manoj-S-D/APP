import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, Filter, Download } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const OrderHistory = () => {
  const { user, token, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    status: ''
  });

  useEffect(() => {
    if (token) fetchHistory();
  }, [token]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.start_date) params.append('start_date', filters.start_date);
      if (filters.end_date) params.append('end_date', filters.end_date);
      if (filters.status) params.append('status', filters.status);
      
      const response = await axios.get(`${API}/orders/admin/history?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
    } catch (error) {
      toast.error('Failed to fetch history');
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const headers = ['Order ID', 'Date', 'Customer', 'Items', 'Total', 'Payment', 'Status'];
    const rows = orders.map(o => [
      o.id.substring(0, 8),
      new Date(o.created_at).toLocaleDateString(),
      o.delivery_address?.phone || 'N/A',
      o.items.map(i => `${i.item_name} x${i.quantity}`).join('; '),
      o.total,
      o.payment_method,
      o.status
    ]);
    
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `swaad-sadan-orders-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported');
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="text-lg">Loading...</div></div>;
  if (!user || (user.role !== 'admin' && user.role !== 'manager')) return <Navigate to="/" />;

  const totalRevenue = orders.filter(o => o.payment_status === 'completed').reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8" data-testid="order-history-page">
      <div className="bg-white border-b py-6 px-4 mb-8">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-3">
          <div>
            <h1 className="text-3xl font-bold" style={{fontFamily: 'Cabinet Grotesk'}}>Order History</h1>
            <p className="text-gray-600 mt-1">Past delivered and cancelled orders</p>
          </div>
          <button onClick={exportToCSV} className="btn-primary py-2 px-4 flex items-center gap-2" data-testid="export-csv-btn">
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4">
        <div className="card p-4 mb-6">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Start Date</label>
              <input
                type="date"
                value={filters.start_date}
                onChange={(e) => setFilters({...filters, start_date: e.target.value})}
                className="px-3 py-2 border-2 rounded-xl"
                data-testid="start-date-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">End Date</label>
              <input
                type="date"
                value={filters.end_date}
                onChange={(e) => setFilters({...filters, end_date: e.target.value})}
                className="px-3 py-2 border-2 rounded-xl"
                data-testid="end-date-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({...filters, status: e.target.value})}
                className="px-3 py-2 border-2 rounded-xl"
                data-testid="status-filter"
              >
                <option value="">Delivered & Cancelled</option>
                <option value="delivered">Delivered Only</option>
                <option value="cancelled">Cancelled Only</option>
              </select>
            </div>
            <button onClick={fetchHistory} className="btn-primary py-2 px-4 flex items-center gap-2" data-testid="apply-filter-btn">
              <Filter size={16} /> Apply
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="card p-4">
            <div className="text-xs text-gray-600">Total Orders</div>
            <div className="text-2xl font-bold text-primary">{orders.length}</div>
          </div>
          <div className="card p-4">
            <div className="text-xs text-gray-600">Total Revenue</div>
            <div className="text-2xl font-bold text-green-600">₹{totalRevenue.toLocaleString()}</div>
          </div>
          <div className="card p-4">
            <div className="text-xs text-gray-600">Avg Order Value</div>
            <div className="text-2xl font-bold text-blue-600">₹{orders.length > 0 ? Math.round(totalRevenue / orders.length) : 0}</div>
          </div>
        </div>

        {loading ? (
          <div className="card p-6"><div className="skeleton h-32 w-full"></div></div>
        ) : orders.length === 0 ? (
          <div className="card p-12 text-center text-gray-500">No orders in this date range</div>
        ) : (
          <div className="card p-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 font-semibold text-gray-600">Order ID</th>
                  <th className="text-left py-3 font-semibold text-gray-600">Date</th>
                  <th className="text-left py-3 font-semibold text-gray-600">Items</th>
                  <th className="text-left py-3 font-semibold text-gray-600">Total</th>
                  <th className="text-left py-3 font-semibold text-gray-600">Payment</th>
                  <th className="text-left py-3 font-semibold text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id} className="border-b hover:bg-gray-50" data-testid={`history-row-${o.id}`}>
                    <td className="py-3 font-medium">{o.id.substring(0, 8)}</td>
                    <td className="py-3 text-gray-600">{new Date(o.created_at).toLocaleString()}</td>
                    <td className="py-3 text-gray-600">{o.items.length} items</td>
                    <td className="py-3 font-bold">₹{o.total}</td>
                    <td className="py-3 text-gray-600">{o.payment_method.toUpperCase()}</td>
                    <td className="py-3">
                      <span className={`badge ${o.status === 'delivered' ? 'badge-veg' : 'badge-bestseller'}`}>
                        {o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderHistory;
