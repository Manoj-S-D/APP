import React, { useEffect, useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Bell, ShoppingBag, X, Calendar, Store, Star, Check, Trash2 } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TYPE_ICONS = {
  new_order: { Icon: ShoppingBag, color: 'text-blue-600 bg-blue-100' },
  order_cancelled: { Icon: X, color: 'text-red-600 bg-red-100' },
  new_review: { Icon: Star, color: 'text-yellow-600 bg-yellow-100' },
  new_catering: { Icon: Calendar, color: 'text-purple-600 bg-purple-100' },
  new_franchise: { Icon: Store, color: 'text-green-600 bg-green-100' },
};

const NotificationsPage = () => {
  const { user, token, loading: authLoading } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (token) fetchAll();
  }, [token, filter]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const url = filter === 'unread' ? `${API}/notifications/admin?unread_only=true&limit=100` : `${API}/notifications/admin?limit=100`;
      const response = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
      setNotifications(response.data);
    } catch (error) {
      toast.error('Failed to fetch');
    } finally {
      setLoading(false);
    }
  };

  const markRead = async (id) => {
    try {
      await axios.put(`${API}/notifications/${id}/read`, {}, { headers: { Authorization: `Bearer ${token}` } });
      fetchAll();
    } catch (error) {}
  };

  const markAllRead = async () => {
    try {
      await axios.put(`${API}/notifications/admin/read-all`, {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('All marked as read');
      fetchAll();
    } catch (error) {}
  };

  const deleteNotif = async (id) => {
    try {
      await axios.delete(`${API}/notifications/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      fetchAll();
    } catch (error) {}
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="text-lg">Loading...</div></div>;
  if (!user || (user.role !== 'admin' && user.role !== 'manager')) return <Navigate to="/" />;

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8" data-testid="notifications-page">
      <div className="bg-white border-b py-6 px-4 mb-8">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2" style={{fontFamily: 'Cabinet Grotesk'}}>
              <Bell className="text-primary" /> Notifications
            </h1>
            <p className="text-gray-600 mt-1">Stay updated on all platform activity</p>
          </div>
          <button onClick={markAllRead} className="btn-primary py-2 px-4 flex items-center gap-2" data-testid="mark-all-btn">
            <Check size={16} /> Mark all read
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4">
        <div className="flex gap-2 mb-6">
          <button onClick={() => setFilter('all')} className={`px-4 py-2 rounded-full ${filter === 'all' ? 'bg-primary text-white' : 'bg-white border-2'}`} data-testid="filter-all">All</button>
          <button onClick={() => setFilter('unread')} className={`px-4 py-2 rounded-full ${filter === 'unread' ? 'bg-primary text-white' : 'bg-white border-2'}`} data-testid="filter-unread">Unread</button>
        </div>

        {loading ? (
          <div className="card p-6"><div className="skeleton h-32 w-full"></div></div>
        ) : notifications.length === 0 ? (
          <div className="card p-12 text-center">
            <Bell className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-500">No notifications</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map(n => {
              const config = TYPE_ICONS[n.type] || { Icon: Bell, color: 'text-gray-600 bg-gray-100' };
              const Icon = config.Icon;
              return (
                <div key={n.id} className={`card p-4 flex gap-3 items-center ${!n.is_read ? 'border-l-4 border-l-primary' : ''}`} data-testid={`notif-${n.id}`}>
                  <div className={`p-3 rounded-full ${config.color}`}><Icon size={20} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold">{n.title}</div>
                    <div className="text-sm text-gray-600">{n.message}</div>
                    <div className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</div>
                  </div>
                  <div className="flex gap-2">
                    {n.link && <Link to={n.link} onClick={() => markRead(n.id)} className="text-sm text-primary font-semibold hover:underline">View</Link>}
                    {!n.is_read && <button onClick={() => markRead(n.id)} className="text-blue-500" data-testid={`read-${n.id}`}><Check size={18} /></button>}
                    <button onClick={() => deleteNotif(n.id)} className="text-red-500" data-testid={`delete-${n.id}`}><Trash2 size={18} /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
