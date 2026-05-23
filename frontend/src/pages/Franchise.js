import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Store, TrendingUp, Users, Award } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Franchise = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    state: '',
    business_experience: '',
    investment_capacity: '',
    preferred_location: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(`${API}/franchise/apply`, formData);
      toast.success('Application submitted successfully! We will contact you soon.');
      setFormData({
        name: '',
        email: '',
        phone: '',
        city: '',
        state: '',
        business_experience: '',
        investment_capacity: '',
        preferred_location: '',
        message: ''
      });
    } catch (error) {
      toast.error('Failed to submit application');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pb-24 md:pb-8" data-testid="franchise-page">
      <div 
        className="relative py-20 px-4 mb-12"
        style={{
          backgroundImage: 'linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.6)), url(https://images.unsplash.com/photo-1622021142947-da7dedc7c39a)',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="max-w-4xl mx-auto text-center text-white">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full mb-6">
              <Store size={20} />
              <span className="text-sm font-semibold uppercase tracking-wide">Franchise Opportunity</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold mb-4" style={{fontFamily: 'Cabinet Grotesk'}}>Join the Swaad Sadan Family</h1>
            <p className="text-lg text-white/90 max-w-2xl mx-auto">Be part of India's fastest growing vegetarian food chain</p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
          {[
            { icon: Store, title: '50+ Outlets', desc: 'Across India' },
            { icon: TrendingUp, title: '30% Growth', desc: 'Year on Year' },
            { icon: Users, title: '10,000+', desc: 'Daily Customers' },
            { icon: Award, title: 'Award Winning', desc: 'Food Quality' }
          ].map((item, index) => (
            <motion.div
              key={index}
              className="card p-6 text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <item.icon className="mx-auto text-primary mb-3" size={40} />
              <div className="text-2xl font-bold mb-1">{item.title}</div>
              <div className="text-sm text-gray-600">{item.desc}</div>
            </motion.div>
          ))}
        </div>

        <div className="card p-8 mb-12">
          <h2 className="text-3xl font-bold mb-6 text-center" style={{fontFamily: 'Cabinet Grotesk'}}>Why Choose Swaad Sadan Franchise?</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              'Established brand with proven business model',
              'Comprehensive training and support',
              'Premium vegetarian positioning',
              'Marketing and promotional support',
              'Supply chain and vendor management',
              'Technology-driven operations'
            ].map((benefit, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <span className="text-primary text-xl">✓</span>
                <span className="text-gray-700">{benefit}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-8">
          <h2 className="text-3xl font-bold mb-6 text-center" style={{fontFamily: 'Cabinet Grotesk'}}>Apply for Franchise</h2>
          <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-4" data-testid="franchise-form">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Your Name"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
                required
                data-testid="name-input"
              />
              <input
                type="email"
                placeholder="Email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
                required
                data-testid="email-input"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="tel"
                placeholder="Phone Number"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
                required
                data-testid="phone-input"
              />
              <input
                type="text"
                placeholder="City"
                value={formData.city}
                onChange={(e) => setFormData({...formData, city: e.target.value})}
                className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
                required
                data-testid="city-input"
              />
            </div>

            <input
              type="text"
              placeholder="State"
              value={formData.state}
              onChange={(e) => setFormData({...formData, state: e.target.value})}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
              required
              data-testid="state-input"
            />

            <input
              type="text"
              placeholder="Business Experience (e.g., 5 years in hospitality)"
              value={formData.business_experience}
              onChange={(e) => setFormData({...formData, business_experience: e.target.value})}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
              required
              data-testid="experience-input"
            />

            <input
              type="text"
              placeholder="Investment Capacity (e.g., 50-75 lakhs)"
              value={formData.investment_capacity}
              onChange={(e) => setFormData({...formData, investment_capacity: e.target.value})}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
              required
              data-testid="investment-input"
            />

            <input
              type="text"
              placeholder="Preferred Location"
              value={formData.preferred_location}
              onChange={(e) => setFormData({...formData, preferred_location: e.target.value})}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
              required
              data-testid="location-input"
            />

            <textarea
              placeholder="Additional Message (optional)"
              value={formData.message}
              onChange={(e) => setFormData({...formData, message: e.target.value})}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
              rows="4"
              data-testid="message-input"
            ></textarea>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-3 text-lg disabled:opacity-50"
              data-testid="submit-franchise-btn"
            >
              {loading ? 'Submitting...' : 'Submit Application'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Franchise;
