import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Truck, Phone, MapPin, Clock, Package, CheckCircle, ChefHat } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const driverIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/2972/2972185.png',
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
});

const STATUS_STEPS = [
  { key: 'pending', label: 'Order Placed', Icon: Clock },
  { key: 'confirmed', label: 'Confirmed', Icon: CheckCircle },
  { key: 'preparing', label: 'Preparing', Icon: ChefHat },
  { key: 'ready_for_pickup', label: 'Ready', Icon: Package },
  { key: 'out_for_delivery', label: 'Out for Delivery', Icon: Truck },
  { key: 'delivered', label: 'Delivered', Icon: CheckCircle },
];

const OrderTracking = () => {
  const { orderId } = useParams();
  const { token } = useAuth();
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token && orderId) {
      fetchTracking();
      const interval = setInterval(fetchTracking, 15000);
      return () => clearInterval(interval);
    }
  }, [token, orderId]);

  const fetchTracking = async () => {
    try {
      const response = await axios.get(`${API}/delivery/tracking/${orderId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTracking(response.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="card p-6"><div className="skeleton h-32 w-64"></div></div>
      </div>
    );
  }

  if (!tracking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Order not found</h2>
          <Link to="/orders" className="btn-primary">Back to Orders</Link>
        </div>
      </div>
    );
  }

  const currentStepIndex = STATUS_STEPS.findIndex(s => s.key === tracking.status);
  const isDelivering = tracking.status === 'out_for_delivery' && tracking.delivery_lat;

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8" data-testid="tracking-page">
      <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white py-6 px-4">
        <div className="max-w-4xl mx-auto">
          <Link to="/orders" className="text-sm opacity-90 hover:opacity-100">← Back to Orders</Link>
          <h1 className="text-2xl font-bold mt-2" style={{fontFamily: 'Cabinet Grotesk'}}>Track Order #{orderId.substring(0, 8)}</h1>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 mt-6">
        <div className="card p-6 mb-6">
          <h2 className="font-bold text-lg mb-4">Status Timeline</h2>
          <div className="relative">
            {STATUS_STEPS.map((step, idx) => {
              const isComplete = idx <= currentStepIndex;
              const isCurrent = idx === currentStepIndex;
              const Icon = step.Icon;
              
              return (
                <div key={step.key} className="flex items-center gap-4 pb-4 last:pb-0" data-testid={`step-${step.key}`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isComplete ? 'bg-primary text-white' : 'bg-gray-200 text-gray-400'
                  } ${isCurrent ? 'ring-4 ring-orange-200 animate-pulse' : ''}`}>
                    <Icon size={18} />
                  </div>
                  <div className="flex-1">
                    <div className={`font-semibold ${isComplete ? 'text-gray-900' : 'text-gray-400'}`}>{step.label}</div>
                    {isCurrent && <div className="text-xs text-primary font-semibold">In progress</div>}
                  </div>
                  {idx < STATUS_STEPS.length - 1 && (
                    <div className={`absolute left-5 ml-[-1px] w-0.5 ${isComplete && idx < currentStepIndex ? 'bg-primary' : 'bg-gray-200'}`} 
                         style={{ top: `${(idx * 56) + 40}px`, height: '16px' }}></div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {isDelivering && (
          <div className="card p-2 mb-6" style={{ height: '400px' }} data-testid="tracking-map">
            <MapContainer 
              center={[tracking.delivery_lat, tracking.delivery_lng]} 
              zoom={15} 
              style={{ height: '100%', width: '100%', borderRadius: '12px' }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap'
              />
              <Marker position={[tracking.delivery_lat, tracking.delivery_lng]} icon={driverIcon}>
                <Popup>
                  <strong>{tracking.delivery_staff_name || 'Driver'}</strong><br/>
                  Last updated: {tracking.location_updated_at ? new Date(tracking.location_updated_at).toLocaleTimeString() : 'just now'}
                </Popup>
              </Marker>
            </MapContainer>
          </div>
        )}

        {isDelivering && (
          <div className="card p-4 mb-6 bg-gradient-to-r from-orange-50 to-yellow-50 border-2 border-orange-200" data-testid="eta-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Truck className="text-primary" size={32} />
                <div>
                  <div className="font-bold">{tracking.delivery_staff_name || 'Your delivery partner'}</div>
                  <div className="text-sm text-gray-600">is on the way</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-primary">{tracking.eta_minutes || '15'}</div>
                <div className="text-xs text-gray-600">min ETA</div>
              </div>
            </div>
            {tracking.delivery_staff_phone && (
              <a href={`tel:${tracking.delivery_staff_phone}`} className="mt-3 inline-flex items-center gap-2 text-primary font-semibold" data-testid="call-driver">
                <Phone size={16} /> Call Driver
              </a>
            )}
          </div>
        )}

        <div className="card p-6">
          <h2 className="font-bold text-lg mb-3">Order Details</h2>
          <ul className="space-y-1 text-sm">
            {tracking.items.map((item, idx) => (
              <li key={idx} className="flex justify-between">
                <span>{item.item_name} x {item.quantity}</span>
                <span className="text-gray-600">₹{item.subtotal}</span>
              </li>
            ))}
          </ul>
          <div className="border-t mt-3 pt-3 flex justify-between font-bold">
            <span>Total</span>
            <span className="text-primary">₹{tracking.total}</span>
          </div>
          
          {tracking.delivery_address?.address_line1 && (
            <div className="mt-4 text-sm">
              <div className="font-semibold mb-1 flex items-center gap-1"><MapPin size={14} /> Delivery Address</div>
              <div className="text-gray-600">
                {tracking.delivery_address.address_line1}, {tracking.delivery_address.city} - {tracking.delivery_address.pincode}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderTracking;
