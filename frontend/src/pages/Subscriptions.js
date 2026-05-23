import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Pause, Play, X, Package } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Subscriptions = () => {
  const { user, token } = useAuth();
  const [subscriptions, setSubscriptions] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) fetchData();
  }, [token]);

  const fetchData = async () => {
    try {
      const [subRes, plansRes] = await Promise.all([
        axios.get(`${API}/subscriptions/my`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/subscriptions/plans`)
      ]);
      setSubscriptions(subRes.data);
      setPlans(plansRes.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (subscriptionId, action) => {
    try {
      await axios.put(
        `${API}/subscriptions/${subscriptionId}/action`,
        { action },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Subscription ${action}d successfully`);
      fetchData();
    } catch (error) {
      toast.error('Action failed');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please login to view subscriptions</h2>
          <Link to="/auth" className="btn-primary">Login</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 md:pb-8" data-testid="subscriptions-page">
      <div className="bg-gradient-to-r from-orange-50 to-yellow-50 py-12 px-4 mb-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Cabinet Grotesk'}}>My Subscriptions</h1>
          <p className="text-gray-700">Manage your meal plans</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4">
        {loading ? (
          <div className="card p-6"><div className="skeleton h-32 w-full"></div></div>
        ) : subscriptions.length === 0 ? (
          <div className="card p-12 text-center">
            <Package className="mx-auto text-gray-400 mb-4" size={64} />
            <h2 className="text-2xl font-bold mb-2">No Active Subscriptions</h2>
            <p className="text-gray-600 mb-6">Subscribe to a meal plan and enjoy hassle-free dining</p>
            <Link to="/health-box" className="btn-primary">Explore Plans</Link>
          </div>
        ) : (
          <div className="space-y-4 mb-12">
            {subscriptions.map(sub => {
              const plan = plans.find(p => p.id === sub.plan_id);
              return (
                <motion.div key={sub.id} className="card p-6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} data-testid={`subscription-${sub.id}`}>
                  <div className="flex flex-col md:flex-row justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-bold text-lg">{plan?.name || 'Plan'}</h3>
                        <span className={`badge ${
                          sub.status === 'active' ? 'badge-veg' :
                          sub.status === 'paused' ? 'badge-health' : 'badge-bestseller'
                        }`}>{sub.status}</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-1">
                        <Calendar size={14} className="inline mr-1" />
                        {sub.start_date} {sub.end_date && `to ${sub.end_date}`}
                      </p>
                      <p className="text-sm text-gray-600">Delivery time: {sub.delivery_time}</p>
                    </div>
                    <div className="flex gap-2">
                      {sub.status === 'active' && (
                        <button onClick={() => handleAction(sub.id, 'pause')} className="bg-yellow-500 text-white px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-1" data-testid={`pause-${sub.id}`}>
                          <Pause size={14} /> Pause
                        </button>
                      )}
                      {sub.status === 'paused' && (
                        <button onClick={() => handleAction(sub.id, 'resume')} className="btn-primary text-sm py-2 px-4 flex items-center gap-1" data-testid={`resume-${sub.id}`}>
                          <Play size={14} /> Resume
                        </button>
                      )}
                      {sub.status !== 'cancelled' && (
                        <button onClick={() => handleAction(sub.id, 'cancel')} className="bg-red-500 text-white px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-1" data-testid={`cancel-${sub.id}`}>
                          <X size={14} /> Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        <div className="card p-8 bg-orange-50">
          <h3 className="text-2xl font-bold mb-4 text-center" style={{fontFamily: 'Cabinet Grotesk'}}>Discover More Plans</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.slice(0, 3).map(plan => (
              <div key={plan.id} className="bg-white rounded-2xl p-4">
                <h4 className="font-bold mb-2">{plan.name}</h4>
                <div className="text-primary font-bold mb-2">₹{plan.price}/{plan.duration}</div>
                <p className="text-sm text-gray-600">{plan.description}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-6">
            <Link to="/health-box" className="btn-primary">View All Plans</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Subscriptions;
