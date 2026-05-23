import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, TrendingDown, TrendingUp, Activity } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { getErrorMessage } from '../utils/errors';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const HealthBox = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(null);
  const { user, token } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchHealthBoxPlans();
  }, []);

  const fetchHealthBoxPlans = async () => {
    try {
      const response = await axios.get(`${API}/subscriptions/plans?is_health_box=true`);
      setPlans(response.data);
    } catch (error) {
      toast.error('Failed to load plans');
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async (plan) => {
    if (!user) {
      toast.error('Please login to subscribe');
      navigate('/auth');
      return;
    }

    const addrRes = await axios.get(`${API}/users/addresses`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!addrRes.data.length) {
      toast.error('Please add a delivery address first from your profile');
      navigate('/profile');
      return;
    }

    setSubscribing(plan.id);
    try {
      const subRes = await axios.post(`${API}/subscriptions/`, {
        plan_id: plan.id,
        start_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        delivery_address_id: addrRes.data[0].id,
        delivery_time: '12:00',
        auto_renew: false
      }, { headers: { Authorization: `Bearer ${token}` } });

      const payRes = await axios.post(`${API}/payments/create-subscription-order`, {
        amount: plan.price,
        subscription_id: subRes.data.id
      }, { headers: { Authorization: `Bearer ${token}` } });

      const options = {
        key: payRes.data.key_id,
        amount: payRes.data.amount,
        currency: 'INR',
        order_id: payRes.data.razorpay_order_id,
        name: 'Swaad Sadan',
        description: `${plan.name} Subscription`,
        handler: async (response) => {
          await axios.post(`${API}/payments/verify-subscription`, {
            ...response,
            subscription_id: subRes.data.id
          }, { headers: { Authorization: `Bearer ${token}` } });
          toast.success('Subscription activated!');
          navigate('/subscriptions');
        },
        prefill: { name: user.name, email: user.email, contact: user.phone || '' },
        theme: { color: '#EA580C' }
      };
      new window.Razorpay(options).open();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Subscription failed'));
    } finally {
      setSubscribing(null);
    }
  };

  const goalIcons = {
    'weight_loss': <TrendingDown className="text-green-600" size={40} />,
    'muscle_gain': <TrendingUp className="text-blue-600" size={40} />,
    'general_health': <Activity className="text-purple-600" size={40} />
  };

  return (
    <div className="min-h-screen pb-24 md:pb-8" data-testid="health-box-page">
      <div 
        className="relative py-20 px-4 mb-12"
        style={{
          backgroundImage: 'linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.5)), url(https://static.prod-images.emergentagent.com/jobs/3033aae2-23e2-421d-ae2f-8c1d055f6d45/images/e0f44e8bb6aac2166bef8b86796956a1cf64504bc23be63b361bd75b13cd1ad1.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="max-w-4xl mx-auto text-center text-white">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full mb-6">
              <Heart size={20} />
              <span className="text-sm font-semibold uppercase tracking-wide">Health Box Subscriptions</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold mb-4" style={{fontFamily: 'Cabinet Grotesk'}}>Transform Your Health Journey</h1>
            <p className="text-lg text-white/90 max-w-2xl mx-auto">Nutritionist-designed meal plans delivered fresh daily, tailored to your fitness goals</p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {loading ? (
            [1, 2, 3].map(i => (
              <div key={i} className="card p-6">
                <div className="skeleton h-12 w-12 rounded-full mb-4"></div>
                <div className="skeleton h-6 w-3/4 mb-4"></div>
                <div className="skeleton h-4 w-full mb-2"></div>
                <div className="skeleton h-4 w-2/3"></div>
              </div>
            ))
          ) : (
            plans.map((plan, index) => (
              <motion.div
                key={plan.id}
                className="card p-8 hover:shadow-xl transition"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                data-testid={`plan-${plan.id}`}
              >
                <div className="mb-4">
                  {goalIcons[plan.goal_type] || <Heart className="text-primary" size={40} />}
                </div>
                <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                <p className="text-gray-600 mb-4">{plan.description}</p>
                
                <div className="mb-6">
                  <div className="text-3xl font-bold text-primary mb-1">₹{plan.price}</div>
                  <div className="text-sm text-gray-600">{plan.duration} | {plan.meals_per_day} meal(s)/day</div>
                </div>

                <ul className="space-y-2 mb-6">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-sm text-gray-700">
                      <span className="text-green-600">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link to="#" onClick={(e) => { e.preventDefault(); handleSubscribe(plan); }} className="block text-center btn-primary py-3" data-testid={`subscribe-btn-${plan.id}`}>
                  {subscribing === plan.id ? 'Processing...' : 'Subscribe Now'}
                </Link>
              </motion.div>
            ))
          )}
        </div>

        <div className="card p-8 bg-orange-50 border-orange-200">
          <h3 className="text-2xl font-bold mb-4 text-center" style={{fontFamily: 'Cabinet Grotesk'}}>Why Choose Health Box?</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
            <div>
              <div className="text-4xl font-bold text-primary mb-2">300-500</div>
              <div className="text-sm text-gray-600">Calories per meal</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary mb-2">25-35g</div>
              <div className="text-sm text-gray-600">Protein per meal</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary mb-2">100%</div>
              <div className="text-sm text-gray-600">Fresh ingredients</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthBox;
