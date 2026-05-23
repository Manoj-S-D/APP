import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, ChefHat, Package, Truck, RefreshCw, Volume2, VolumeX } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STATUS_FLOW = {
  pending: { next: 'confirmed', label: 'Confirm', icon: Clock, color: 'bg-yellow-100 text-yellow-800 border-yellow-300' },
  confirmed: { next: 'preparing', label: 'Start Preparing', icon: ChefHat, color: 'bg-blue-100 text-blue-800 border-blue-300' },
  preparing: { next: 'ready_for_pickup', label: 'Mark Ready', icon: ChefHat, color: 'bg-orange-100 text-orange-800 border-orange-300' },
  ready_for_pickup: { next: 'out_for_delivery', label: 'Out for Delivery', icon: Package, color: 'bg-purple-100 text-purple-800 border-purple-300' },
  out_for_delivery: { next: 'delivered', label: 'Mark Delivered', icon: Truck, color: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
};

const KitchenDisplay = () => {
  const { user, token, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lastOrderCount, setLastOrderCount] = useState(0);
  const [refreshInterval, setRefreshInterval] = useState(15);

  useEffect(() => {
    if (!token) return;
    fetchKitchenOrders();
    const interval = setInterval(fetchKitchenOrders, refreshInterval * 1000);
    return () => clearInterval(interval);
  }, [token, refreshInterval]);

  const fetchKitchenOrders = async () => {
    try {
      setRefreshing(true);
      const response = await axios.get(`${API}/orders/admin/kitchen`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = response.data;
      
      const newCount = (data.pending || []).length;
      if (soundEnabled && newCount > lastOrderCount && lastOrderCount > 0) {
        try {
          new Audio('data:audio/wav;base64,UklGRn4CAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVoCAACAh4mLi4uLi4eHh4eDg4ODg4eHi4uPj5OTk5OTk5OPj4uHg4ODg3+Af4F/gX+Bf4F/gYGBgYGBgYGCgoKCgoKCgoKDg4ODhISEhISEhYWFhYWFhoaGhoaGh4eHh4eHh4iIiIiIiIiIiYmJiYmJiYmKioqKioqKioqLi4uLi4uLi4uMjIyMjIyMjIyNjY2NjY2NjY6Ojo6Ojo6OjpCQkJCQkJCQkJGRkZGRkZGRk5OTk5OTk5OUlJSUlJSUlJSWlpaWlpaWlpiYmJiYmJiYmJqampqampqamp2dnZ2dnZ2doKCgoKCgoKChoaGhoaGhoaWlpaWlpaWlqKioqKioqKitra2tra2trbCwsLCwsLCwtra2tra2trbBwcHBwcHBwcfHx8fHx8fH').play();
        } catch (e) {}
        toast.success(`${newCount - lastOrderCount} new order(s) received!`);
      }
      setLastOrderCount(newCount);
      
      setOrders(data);
    } catch (error) {
      console.error('Error fetching kitchen orders:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const advanceStatus = async (orderId, currentStatus) => {
    const next = STATUS_FLOW[currentStatus]?.next;
    if (!next) return;
    
    try {
      await axios.put(`${API}/orders/${orderId}/status`, { status: next }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Order moved to ${next.replace('_', ' ')}`);
      fetchKitchenOrders();
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  const getElapsedMinutes = (createdAt) => {
    const diff = (new Date() - new Date(createdAt)) / 60000;
    return Math.floor(diff);
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="text-lg">Loading...</div></div>;
  if (!user || (user.role !== 'admin' && user.role !== 'manager' && user.role !== 'kitchen')) return <Navigate to="/" />;

  const columns = ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery'];

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-24 md:pb-8" data-testid="kitchen-display">
      <div className="bg-gray-800 border-b border-gray-700 py-4 px-4 sticky top-0 z-40">
        <div className="max-w-full mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ChefHat className="text-orange-400" size={28} />
            <h1 className="text-2xl font-bold" style={{fontFamily: 'Cabinet Grotesk'}}>Kitchen Display</h1>
            <span className="text-sm text-gray-400">Auto-refresh: {refreshInterval}s</span>
          </div>
          <div className="flex items-center gap-3">
            <select 
              value={refreshInterval} 
              onChange={(e) => setRefreshInterval(Number(e.target.value))}
              className="bg-gray-700 text-white px-3 py-1 rounded-lg text-sm border border-gray-600"
              data-testid="refresh-interval-select"
            >
              <option value={5}>5s</option>
              <option value={10}>10s</option>
              <option value={15}>15s</option>
              <option value={30}>30s</option>
              <option value={60}>60s</option>
            </select>
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="bg-gray-700 p-2 rounded-lg hover:bg-gray-600"
              data-testid="toggle-sound"
            >
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
            <button
              onClick={fetchKitchenOrders}
              className={`bg-orange-500 hover:bg-orange-600 p-2 rounded-lg ${refreshing ? 'animate-spin' : ''}`}
              data-testid="refresh-button"
            >
              <RefreshCw size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 overflow-x-auto">
        <div className="flex gap-4 min-w-max">
          {columns.map(status => {
            const statusOrders = orders[status] || [];
            const config = STATUS_FLOW[status];
            const Icon = config?.icon || Clock;
            
            return (
              <div key={status} className="w-80 flex-shrink-0" data-testid={`column-${status}`}>
                <div className="bg-gray-800 rounded-2xl p-4 sticky top-20">
                  <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-700">
                    <Icon size={20} className="text-orange-400" />
                    <h2 className="font-bold capitalize">{status.replace('_', ' ')}</h2>
                    <span className="ml-auto bg-orange-500 text-white text-xs px-2 py-1 rounded-full font-bold">{statusOrders.length}</span>
                  </div>
                  
                  <div className="space-y-3 max-h-[calc(100vh-200px)] overflow-y-auto">
                    <AnimatePresence>
                      {statusOrders.map(order => {
                        const elapsed = getElapsedMinutes(order.created_at);
                        const isUrgent = elapsed > 20;
                        
                        return (
                          <motion.div
                            key={order.id}
                            layout
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: 100 }}
                            className={`rounded-xl p-3 border-2 ${isUrgent ? 'bg-red-900/40 border-red-500' : 'bg-gray-700 border-gray-600'}`}
                            data-testid={`kitchen-order-${order.id}`}
                          >
                            <div className="flex justify-between items-start mb-2">
                              <span className="font-bold text-sm">#{order.id.substring(0, 8)}</span>
                              <span className={`text-xs px-2 py-1 rounded-full ${isUrgent ? 'bg-red-500' : 'bg-gray-600'}`}>
                                {elapsed}m
                              </span>
                            </div>
                            
                            <div className="text-xs text-gray-300 mb-2">
                              {order.delivery_type === 'pickup' ? '🏪 Pickup' : '🛵 Delivery'}
                              {' • '}
                              {order.payment_method.toUpperCase()}
                            </div>
                            
                            <ul className="text-sm space-y-1 mb-3">
                              {order.items.map((item, idx) => (
                                <li key={idx} className="text-gray-200">
                                  <span className="font-bold text-orange-300">{item.quantity}x</span> {item.item_name}
                                </li>
                              ))}
                            </ul>
                            
                            {order.notes && (
                              <div className="text-xs bg-yellow-900/30 border border-yellow-700 rounded p-2 mb-2">
                                📝 {order.notes}
                              </div>
                            )}
                            
                            <div className="text-xs text-gray-400 mb-2">Total: ₹{order.total}</div>
                            
                            {config?.next && (
                              <button
                                onClick={() => advanceStatus(order.id, status)}
                                className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 rounded-lg text-sm font-semibold transition"
                                data-testid={`advance-${order.id}`}
                              >
                                {config.label} →
                              </button>
                            )}
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                    
                    {statusOrders.length === 0 && (
                      <div className="text-center text-gray-500 py-6 text-sm">No orders</div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default KitchenDisplay;
