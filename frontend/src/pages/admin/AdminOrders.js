import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Download } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminOrders = () => {
  const { user, token, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (token) fetchOrders();
  }, [token, filter]);

  const fetchOrders = async () => {
    try {
      const url = filter === 'all' ? `${API}/orders/admin/all` : `${API}/orders/admin/all?status=${filter}`;
      const response = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
      setOrders(response.data);
    } catch (error) {
      toast.error('Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await axios.put(`${API}/orders/${orderId}/status`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Order status updated');
      fetchOrders();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="text-lg">Loading...</div></div>;
  if (!user || (user.role !== 'admin' && user.role !== 'manager')) return <Navigate to="/" />;

  const statuses = ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled'];

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8" data-testid="admin-orders-page">
      <div className="bg-white border-b py-6 px-4 mb-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold" style={{fontFamily: 'Cabinet Grotesk'}}>Manage Orders</h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-6 flex gap-2 overflow-x-auto scrollbar-hide">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-full whitespace-nowrap ${filter === 'all' ? 'bg-primary text-white' : 'bg-white border-2 border-gray-200'}`}
            data-testid="filter-all"
          >All</button>
          {statuses.map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-full whitespace-nowrap capitalize ${filter === status ? 'bg-primary text-white' : 'bg-white border-2 border-gray-200'}`}
              data-testid={`filter-${status}`}
            >{status.replace('_', ' ')}</button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1,2,3].map(i => <div key={i} className="card p-6"><div className="skeleton h-6 w-1/3 mb-2"></div><div className="skeleton h-4 w-full"></div></div>)}
          </div>
        ) : orders.length === 0 ? (
          <div className="card p-12 text-center text-gray-500">No orders found</div>
        ) : (
          <div className="space-y-4">
            {orders.map(order => (
              <div key={order.id} className="card p-6" data-testid={`admin-order-${order.id}`}>
                <div className="flex flex-col md:flex-row justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-bold">Order #{order.id.substring(0, 8)}</span>
                      <span className={`badge ${
                        order.status === 'delivered' ? 'badge-veg' :
                        order.status === 'pending' ? 'badge-bestseller' : 'badge-health'
                      }`}>{order.status}</span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{new Date(order.created_at).toLocaleString()}</p>
                    <div className="text-sm space-y-1">
                      {order.items.map((item, idx) => (
                        <div key={idx}>{item.item_name} x {item.quantity}</div>
                      ))}
                    </div>
                    {order.delivery_address && order.delivery_address.address_line1 && (
                      <p className="text-sm text-gray-600 mt-2">
                        {order.delivery_address.address_line1}, {order.delivery_address.city}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="text-2xl font-bold text-primary">₹{order.total}</div>
                    <div className="text-sm text-gray-600">{order.payment_method.toUpperCase()}</div>
                    <select
                      value={order.status}
                      onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                      className="px-3 py-2 border-2 rounded-xl text-sm"
                      data-testid={`status-select-${order.id}`}
                    >
                      {statuses.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                    <button
                      onClick={async () => {
                        try {
                          const r = await axios.get(`${API}/invoices/order/${order.id}`, {
                            headers: { Authorization: `Bearer ${token}` },
                            responseType: 'blob'
                          });
                          const url = window.URL.createObjectURL(new Blob([r.data], { type: 'application/pdf' }));
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `invoice-${order.id.substring(0, 8)}.pdf`;
                          a.click();
                          window.URL.revokeObjectURL(url);
                          toast.success('Invoice downloaded');
                        } catch { toast.error('Failed'); }
                      }}
                      className="text-xs flex items-center gap-1 text-gray-700 hover:text-primary"
                      data-testid={`download-invoice-${order.id}`}
                    >
                      <Download size={12} /> Invoice
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminOrders;
