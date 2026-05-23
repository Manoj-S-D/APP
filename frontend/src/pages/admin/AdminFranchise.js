import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminFranchise = () => {
  const { user, token, loading: authLoading } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) fetchApplications();
  }, [token]);

  const fetchApplications = async () => {
    try {
      const response = await axios.get(`${API}/franchise/applications/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setApplications(response.data);
    } catch (error) {
      toast.error('Failed to fetch applications');
    } finally {
      setLoading(false);
    }
  };

  const updateApplication = async (id, updates) => {
    try {
      await axios.put(`${API}/franchise/applications/${id}`, updates, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Updated successfully');
      fetchApplications();
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="text-lg">Loading...</div></div>;
  if (!user || (user.role !== 'admin' && user.role !== 'manager')) return <Navigate to="/" />;

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8" data-testid="admin-franchise-page">
      <div className="bg-white border-b py-6 px-4 mb-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold" style={{fontFamily: 'Cabinet Grotesk'}}>Franchise Applications</h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4">
        {loading ? (
          <div className="card p-6"><div className="skeleton h-32 w-full"></div></div>
        ) : applications.length === 0 ? (
          <div className="card p-12 text-center text-gray-500">No franchise applications yet</div>
        ) : (
          <div className="space-y-4">
            {applications.map(app => (
              <div key={app.id} className="card p-6" data-testid={`app-${app.id}`}>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-lg">{app.name}</h3>
                    <p className="text-sm text-gray-600">{app.email} | {app.phone}</p>
                  </div>
                  <span className={`badge ${
                    app.status === 'approved' ? 'badge-veg' :
                    app.status === 'rejected' ? 'badge-bestseller' : 'badge-health'
                  }`}>{app.status}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 text-sm">
                  <div><span className="font-semibold">Location:</span> {app.city}, {app.state}</div>
                  <div><span className="font-semibold">Preferred:</span> {app.preferred_location}</div>
                  <div><span className="font-semibold">Experience:</span> {app.business_experience}</div>
                  <div><span className="font-semibold">Investment:</span> {app.investment_capacity}</div>
                </div>
                {app.message && (
                  <div className="text-sm mb-4">
                    <p className="font-semibold mb-1">Message:</p>
                    <p className="text-gray-600">{app.message}</p>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => updateApplication(app.id, { status: 'under_review' })} className="bg-blue-500 text-white py-2 px-4 rounded-full font-semibold text-sm" data-testid={`review-${app.id}`}>Under Review</button>
                  <button onClick={() => updateApplication(app.id, { status: 'approved' })} className="btn-primary py-2 px-4 text-sm" data-testid={`approve-${app.id}`}>Approve</button>
                  <button onClick={() => updateApplication(app.id, { status: 'rejected' })} className="bg-red-500 text-white py-2 px-4 rounded-full font-semibold text-sm" data-testid={`reject-${app.id}`}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminFranchise;
