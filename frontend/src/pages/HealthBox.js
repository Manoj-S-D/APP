import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, TrendingDown, TrendingUp, Activity } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const HealthBox = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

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

                <Link to="/subscriptions/subscribe" className="block text-center btn-primary py-3" data-testid={`subscribe-btn-${plan.id}`}>
                  Subscribe Now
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
