import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Package, Clock, Check, Truck, Star, Download } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { ReviewForm } from '../components/Reviews';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const downloadInvoice = async (orderId, token) => {
  try {
    const response = await axios.get(`${API}/invoices/order/${orderId}`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: 'blob'
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice-${orderId.substring(0, 8)}.pdf`;
    link.click();
    window.URL.revokeObjectURL(url);
    toast.success('Invoice downloaded');
  } catch (error) {
    toast.error('Failed to download invoice');
  }
};

const MyOrders = () => {
  const { token, user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewingOrder, setReviewingOrder] = useState(null);

  useEffect(() => {
    if (token) {
      fetchOrders();
    }
  }, [token]);

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${API}/orders/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
    } catch (error) {
      toast.error('Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Clock className="text-yellow-500" />;
      case 'confirmed': return <Check className="text-blue-500" />;
      case 'preparing': return <Package className="text-orange-500" />;
      case 'out_for_delivery': return <Truck className="text-purple-500" />;
      case 'delivered': return <Check className="text-green-500" />;
      default: return <Clock />;
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please login to view orders</h2>
          <Link to="/auth" className="btn-primary">Login</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 md:pb-8" data-testid="orders-page">
      <div className="bg-gradient-to-r from-orange-50 to-yellow-50 py-12 px-4 mb-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Cabinet Grotesk'}}>My Orders</h1>
          <p className="text-gray-700">Track and manage your orders</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="card p-6">
                <div className="skeleton h-6 w-1/3 mb-4"></div>
                <div className="skeleton h-4 w-full mb-2"></div>
                <div className="skeleton h-4 w-2/3"></div>
              </div>
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="card p-12 text-center">
            <Package className="mx-auto text-gray-400 mb-4" size={64} />
            <h2 className="text-2xl font-bold mb-2">No orders yet</h2>
            <p className="text-gray-600 mb-6">Start ordering to see your order history</p>
            <Link to="/menu" className="btn-primary">Browse Menu</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order, index) => (
              <motion.div
                key={order.id}
                className="card p-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                data-testid={`order-${order.id}`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {getStatusIcon(order.status)}
                      <span className="font-bold text-lg capitalize">{order.status.replace('_', ' ')}</span>
                    </div>
                    <p className="text-sm text-gray-600">Order ID: {order.id}</p>
                    <p className="text-sm text-gray-600">{new Date(order.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary">₹{order.total}</div>
                    <div className="text-sm text-gray-600">{order.payment_method === 'cod' ? 'COD' : 'Paid'}</div>
                    {['confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery'].includes(order.status) && order.delivery_type === 'delivery' && (
                      <Link to={`/track/${order.id}`} className="inline-block mt-2 text-xs font-semibold text-primary bg-orange-50 px-3 py-1 rounded-full hover:bg-orange-100" data-testid={`track-${order.id}`}>
                        Track Order →
                      </Link>
                    )}
                    <button
                      onClick={() => downloadInvoice(order.id, token)}
                      className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-gray-700 bg-gray-100 px-3 py-1 rounded-full hover:bg-gray-200"
                      data-testid={`invoice-${order.id}`}
                    >
                      <Download size={12} /> Invoice
                    </button>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-semibold mb-2">Items:</h4>
                  <ul className="space-y-1">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="text-sm text-gray-700">
                        {item.item_name} x {item.quantity}
                      </li>
                    ))}
                  </ul>
                </div>

                {order.delivery_type === 'delivery' && order.delivery_address && (
                  <div className="border-t mt-4 pt-4">
                    <h4 className="font-semibold mb-1">Delivery Address:</h4>
                    <p className="text-sm text-gray-600">
                      {order.delivery_address.address_line1}, {order.delivery_address.city}
                    </p>
                  </div>
                )}

                {order.status === 'delivered' && (
                  <div className="border-t mt-4 pt-4">
                    <button
                      onClick={() => setReviewingOrder(reviewingOrder === order.id ? null : order.id)}
                      className="flex items-center gap-2 text-primary font-semibold text-sm hover:underline"
                      data-testid={`review-toggle-${order.id}`}
                    >
                      <Star size={16} className="fill-yellow-400 text-yellow-400" />
                      {reviewingOrder === order.id ? 'Hide Reviews' : 'Rate this order'}
                    </button>

                    {reviewingOrder === order.id && (
                      <div className="mt-4 space-y-3">
                        {order.items.map((item, idx) => (
                          <ReviewForm
                            key={idx}
                            itemId={item.item_id}
                            itemName={item.item_name}
                            orderId={order.id}
                            onSuccess={() => setReviewingOrder(null)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyOrders;
