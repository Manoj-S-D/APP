import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminCatering = () => {
  const { user, token, loading: authLoading } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) fetchRequests();
  }, [token]);

  const fetchRequests = async () => {
    try {
      const response = await axios.get(`${API}/catering/requests/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequests(response.data);
    } catch (error) {
      toast.error('Failed to fetch requests');
    } finally {
      setLoading(false);
    }
  };

  const updateRequest = async (id, updates) => {
    try {
      await axios.put(`${API}/catering/requests/${id}`, updates, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Updated successfully');
      fetchRequests();
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="text-lg">Loading...</div></div>;
  if (!user || (user.role !== 'admin' && user.role !== 'manager')) return <Navigate to="/" />;

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8" data-testid="admin-catering-page">
      <div className="bg-white border-b py-6 px-4 mb-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold" style={{fontFamily: 'Cabinet Grotesk'}}>Catering Requests</h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4">
        {loading ? (
          <div className="card p-6"><div className="skeleton h-32 w-full"></div></div>
        ) : requests.length === 0 ? (
          <div className="card p-12 text-center text-gray-500">No catering requests yet</div>
        ) : (
          <div className="space-y-4">
            {requests.map(req => (
              <div key={req.id} className="card p-6" data-testid={`request-${req.id}`}>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-lg">{req.name}</h3>
                    <p className="text-sm text-gray-600">{req.email} | {req.phone}</p>
                  </div>
                  <span className={`badge ${
                    req.status === 'approved' ? 'badge-veg' :
                    req.status === 'rejected' ? 'badge-bestseller' : 'badge-health'
                  }`}>{req.status}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 text-sm">
                  <div><span className="font-semibold">Event:</span> {req.event_type}</div>
                  <div><span className="font-semibold">Date:</span> {req.event_date}</div>
                  <div><span className="font-semibold">Guests:</span> {req.guest_count}</div>
                  <div><span className="font-semibold">Venue:</span> {req.venue_address}</div>
                </div>
                <div className="text-sm mb-4">
                  <p className="font-semibold mb-1">Menu Preferences:</p>
                  <p className="text-gray-600">{req.menu_preferences}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => updateRequest(req.id, { status: 'approved' })} className="btn-primary py-2 px-4 text-sm" data-testid={`approve-${req.id}`}>Approve</button>
                  <button onClick={() => updateRequest(req.id, { status: 'rejected' })} className="bg-red-500 text-white py-2 px-4 rounded-full font-semibold text-sm" data-testid={`reject-${req.id}`}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminCatering;
