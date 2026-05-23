import React, { useEffect, useState, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Truck, Package, MapPin, Phone, Navigation, CheckCircle, RefreshCw } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { getErrorMessage } from '../utils/errors';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DeliveryPortal = () => {
  const { user, token, loading: authLoading } = useAuth();
  const [available, setAvailable] = useState([]);
  const [assigned, setAssigned] = useState([]);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [tracking, setTracking] = useState(false);
  const watchIdRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCurrentLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.warn('GPS error:', err.message),
        { enableHighAccuracy: true }
      );
    }
  }, []);

  const fetchData = async () => {
    try {
      const [avRes, asRes] = await Promise.all([
        axios.get(`${API}/delivery/available`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/delivery/assigned`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setAvailable(avRes.data);
      setAssigned(asRes.data.filter(o => ['out_for_delivery', 'ready_for_pickup'].includes(o.status)));
    } catch (error) {
      console.error(error);
    }
  };

  const acceptOrder = async (orderId) => {
    try {
      await axios.put(`${API}/delivery/orders/${orderId}/accept`, {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Order accepted!');
      fetchData();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to accept'));
    }
  };

  const startTracking = (orderId) => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported');
      return;
    }
    setActiveOrder(orderId);
    setTracking(true);
    
    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCurrentLocation({ lat, lng });
        try {
          await axios.put(
            `${API}/delivery/orders/${orderId}/location`,
            { lat, lng, eta_minutes: 15 },
            { headers: { Authorization: `Bearer ${token}` } }
          );
        } catch (e) {}
      },
      (err) => toast.error(`GPS error: ${err.message}`),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
    );
    toast.success('GPS broadcasting started');
  };

  const stopTracking = () => {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setTracking(false);
    setActiveOrder(null);
    toast.success('GPS broadcasting stopped');
  };

  const markDelivered = async (orderId) => {
    if (!window.confirm('Mark this order as delivered?')) return;
    try {
      await axios.put(`${API}/delivery/orders/${orderId}/delivered`, {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Marked as delivered!');
      if (activeOrder === orderId) stopTracking();
      fetchData();
    } catch (error) {
      toast.error('Failed to mark delivered');
    }
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="text-lg">Loading...</div></div>;
  if (!user) return <Navigate to="/auth" />;
  if (!['delivery', 'admin', 'manager'].includes(user.role)) return <Navigate to="/" />;

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8" data-testid="delivery-portal">
      <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white py-6 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <Truck size={32} />
              <div>
                <h1 className="text-2xl font-bold" style={{fontFamily: 'Cabinet Grotesk'}}>Delivery Portal</h1>
                <p className="text-sm opacity-90">Welcome, {user.name}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs opacity-90">Active deliveries</div>
              <div className="text-3xl font-bold" data-testid="active-count">{assigned.length}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 mt-6">
        {currentLocation && (
          <div className="card p-2 mb-6" style={{ height: '300px' }} data-testid="delivery-map">
            <MapContainer center={[currentLocation.lat, currentLocation.lng]} zoom={14} style={{ height: '100%', width: '100%', borderRadius: '12px' }}>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap'
              />
              <Marker position={[currentLocation.lat, currentLocation.lng]}>
                <Popup>You are here {tracking && '(broadcasting)'}</Popup>
              </Marker>
            </MapContainer>
          </div>
        )}

        {assigned.length > 0 && (
          <div className="mb-6">
            <h2 className="text-xl font-bold mb-3 flex items-center gap-2">
              <Package className="text-primary" /> My Active Deliveries
            </h2>
            <div className="space-y-3">
              {assigned.map(order => (
                <div key={order.id} className="card p-4" data-testid={`active-order-${order.id}`}>
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <div className="font-bold">#{order.id.substring(0, 8)}</div>
                      <span className="badge badge-health text-xs">{order.status.replace('_', ' ')}</span>
                    </div>
                    <div className="text-xl font-bold text-primary">₹{order.total}</div>
                  </div>
                  
                  {order.delivery_address && (
                    <div className="text-sm text-gray-700 mb-3">
                      <div className="flex items-start gap-2">
                        <MapPin size={16} className="mt-0.5 text-primary flex-shrink-0" />
                        <div>
                          {order.delivery_address.address_line1}, {order.delivery_address.city} - {order.delivery_address.pincode}
                        </div>
                      </div>
                      {order.delivery_address.phone && (
                        <a href={`tel:${order.delivery_address.phone}`} className="flex items-center gap-2 mt-1 text-primary font-semibold">
                          <Phone size={14} /> {order.delivery_address.phone}
                        </a>
                      )}
                    </div>
                  )}

                  <ul className="text-xs text-gray-600 mb-3">
                    {order.items.slice(0, 3).map((item, idx) => (
                      <li key={idx}>• {item.item_name} x {item.quantity}</li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-2">
                    {!tracking || activeOrder !== order.id ? (
                      <button onClick={() => startTracking(order.id)} className="btn-primary py-2 px-4 text-sm flex items-center gap-1" data-testid={`start-gps-${order.id}`}>
                        <Navigation size={14} /> Start GPS
                      </button>
                    ) : (
                      <button onClick={stopTracking} className="bg-yellow-500 text-white py-2 px-4 rounded-full text-sm flex items-center gap-1 font-semibold" data-testid={`stop-gps-${order.id}`}>
                        <RefreshCw size={14} className="animate-spin" /> Stop GPS
                      </button>
                    )}
                    <button onClick={() => markDelivered(order.id)} className="bg-green-500 text-white py-2 px-4 rounded-full text-sm flex items-center gap-1 font-semibold" data-testid={`deliver-${order.id}`}>
                      <CheckCircle size={14} /> Mark Delivered
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <h2 className="text-xl font-bold mb-3 flex items-center gap-2">
            <Package className="text-gray-600" /> Available Orders ({available.length})
          </h2>
          {available.length === 0 ? (
            <div className="card p-8 text-center text-gray-500">No orders available for pickup</div>
          ) : (
            <div className="space-y-3">
              {available.map(order => (
                <div key={order.id} className="card p-4 border-2 border-orange-200" data-testid={`available-order-${order.id}`}>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-bold">#{order.id.substring(0, 8)}</div>
                      <div className="text-xs text-gray-500">{new Date(order.created_at).toLocaleTimeString()}</div>
                    </div>
                    <div className="text-xl font-bold text-primary">₹{order.total}</div>
                  </div>
                  
                  {order.delivery_address && (
                    <div className="text-sm text-gray-700 mb-3">
                      📍 {order.delivery_address.address_line1}, {order.delivery_address.city}
                    </div>
                  )}

                  <button onClick={() => acceptOrder(order.id)} className="w-full btn-primary py-2 text-sm" data-testid={`accept-${order.id}`}>
                    Accept Order
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DeliveryPortal;
