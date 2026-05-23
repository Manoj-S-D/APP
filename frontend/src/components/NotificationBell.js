import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ShoppingBag, X, Calendar, Store, Star } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TYPE_ICONS = {
  new_order: { Icon: ShoppingBag, color: 'text-blue-600 bg-blue-100' },
  order_cancelled: { Icon: X, color: 'text-red-600 bg-red-100' },
  new_review: { Icon: Star, color: 'text-yellow-600 bg-yellow-100' },
  new_catering: { Icon: Calendar, color: 'text-purple-600 bg-purple-100' },
  new_franchise: { Icon: Store, color: 'text-green-600 bg-green-100' },
};

const NotificationBell = () => {
  const { user, token } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);

  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  useEffect(() => {
    if (!token || !isAdmin) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, [token, isAdmin]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const [listRes, countRes] = await Promise.all([
        axios.get(`${API}/notifications/admin?limit=10`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/notifications/admin/unread-count`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setNotifications(listRes.data);
      setUnreadCount(countRes.data.count);
    } catch (error) {
      // silent
    }
  };

  const markAsRead = async (id, link) => {
    try {
      await axios.put(`${API}/notifications/${id}/read`, {}, { headers: { Authorization: `Bearer ${token}` } });
      fetchNotifications();
    } catch (error) {}
    setOpen(false);
    if (link) window.location.href = link;
  };

  const markAllRead = async () => {
    try {
      await axios.put(`${API}/notifications/admin/read-all`, {}, { headers: { Authorization: `Bearer ${token}` } });
      fetchNotifications();
    } catch (error) {}
  };

  if (!isAdmin) return null;

  return (
    <div className="relative" ref={dropdownRef} data-testid="notification-bell-wrapper">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 hover:bg-gray-100 rounded-full transition"
        data-testid="notification-bell"
      >
        <Bell size={22} className="text-gray-700" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center" data-testid="unread-badge">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 max-h-[500px] flex flex-col" data-testid="notification-dropdown">
          <div className="flex items-center justify-between p-4 border-b">
            <h3 className="font-bold text-lg">Notifications</h3>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-xs text-primary font-semibold hover:underline" data-testid="mark-all-read">
                Mark all read
              </button>
            )}
          </div>
          
          <div className="overflow-y-auto flex-1">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500 text-sm">No notifications yet</div>
            ) : (
              notifications.map(n => {
                const config = TYPE_ICONS[n.type] || { Icon: Bell, color: 'text-gray-600 bg-gray-100' };
                const Icon = config.Icon;
                
                return (
                  <button
                    key={n.id}
                    onClick={() => markAsRead(n.id, n.link)}
                    className={`w-full text-left p-3 border-b hover:bg-gray-50 transition flex gap-3 ${!n.is_read ? 'bg-orange-50' : ''}`}
                    data-testid={`notification-${n.id}`}
                  >
                    <div className={`p-2 rounded-full ${config.color} flex-shrink-0`}>
                      <Icon size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm">{n.title}</div>
                      <div className="text-xs text-gray-600 truncate">{n.message}</div>
                      <div className="text-xs text-gray-400 mt-1">
                        {new Date(n.created_at).toLocaleString()}
                      </div>
                    </div>
                    {!n.is_read && <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-2"></div>}
                  </button>
                );
              })
            )}
          </div>
          
          <Link to="/admin/notifications" onClick={() => setOpen(false)} className="block text-center text-sm font-semibold text-primary p-3 border-t hover:bg-gray-50" data-testid="view-all-notifications">
            View all notifications →
          </Link>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
