import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Calendar, MapPin, MessageSquare } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-hot-toast';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Catering = () => {
  const { token } = useAuth();
  const [packages, setPackages] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    event_type: 'wedding',
    event_date: '',
    guest_count: '',
    venue_address: '',
    menu_preferences: '',
    special_requirements: '',
    budget_range: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const response = await axios.get(`${API}/catering/packages`);
      setPackages(response.data);
    } catch (error) {
      console.error('Error fetching packages:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.post(`${API}/catering/requests`, formData, { headers });
      toast.success('Catering request submitted successfully! We will contact you soon.');
      setFormData({
        name: '',
        email: '',
        phone: '',
        event_type: 'wedding',
        event_date: '',
        guest_count: '',
        venue_address: '',
        menu_preferences: '',
        special_requirements: '',
        budget_range: ''
      });
    } catch (error) {
      toast.error('Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pb-24 md:pb-8" data-testid="catering-page">
      <div 
        className="relative py-20 px-4 mb-12"
        style={{
          backgroundImage: 'linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.5)), url(https://static.prod-images.emergentagent.com/jobs/3033aae2-23e2-421d-ae2f-8c1d055f6d45/images/c216ef4cb8ec0bd66c5a5e8b7b0eef4643e8e2d4b2ad811f1403912d153adc99.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="max-w-4xl mx-auto text-center text-white">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-4xl sm:text-5xl font-bold mb-4" style={{fontFamily: 'Cabinet Grotesk'}}>Event Catering Services</h1>
            <p className="text-lg text-white/90 max-w-2xl mx-auto">Make your events memorable with our professional catering services</p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-12">
          <h2 className="text-3xl font-bold mb-8 text-center" style={{fontFamily: 'Cabinet Grotesk'}}>Our Catering Packages</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {packages.map((pkg, index) => (
              <motion.div
                key={pkg.id}
                className="card p-8"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                data-testid={`package-${pkg.id}`}
              >
                <div className="h-48 mb-6 rounded-2xl overflow-hidden">
                  <img src={pkg.image_url} alt={pkg.name} className="w-full h-full object-cover" />
                </div>
                <h3 className="text-2xl font-bold mb-2">{pkg.name}</h3>
                <p className="text-gray-600 mb-4">{pkg.description}</p>
                <div className="mb-4">
                  <span className="text-3xl font-bold text-primary">₹{pkg.price_per_plate}</span>
                  <span className="text-gray-600">/plate</span>
                </div>
                <div className="text-sm text-gray-600 mb-4">Minimum {pkg.min_guests} guests</div>
                <ul className="space-y-1 mb-6">
                  {pkg.menu_items.map((item, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-sm text-gray-700">
                      <span className="text-green-600">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="card p-8">
          <h2 className="text-3xl font-bold mb-6 text-center" style={{fontFamily: 'Cabinet Grotesk'}}>Request a Quotation</h2>
          <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-4" data-testid="catering-form">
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
              <select
                value={formData.event_type}
                onChange={(e) => setFormData({...formData, event_type: e.target.value})}
                className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
                data-testid="event-type-select"
              >
                <option value="wedding">Wedding</option>
                <option value="corporate">Corporate Event</option>
                <option value="birthday">Birthday Party</option>
                <option value="festival">Festival Celebration</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="date"
                value={formData.event_date}
                onChange={(e) => setFormData({...formData, event_date: e.target.value})}
                className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
                required
                data-testid="event-date-input"
              />
              <input
                type="number"
                placeholder="Number of Guests"
                value={formData.guest_count}
                onChange={(e) => setFormData({...formData, guest_count: e.target.value})}
                className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
                required
                data-testid="guest-count-input"
              />
            </div>

            <textarea
              placeholder="Venue Address"
              value={formData.venue_address}
              onChange={(e) => setFormData({...formData, venue_address: e.target.value})}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
              rows="2"
              required
              data-testid="venue-input"
            ></textarea>

            <textarea
              placeholder="Menu Preferences"
              value={formData.menu_preferences}
              onChange={(e) => setFormData({...formData, menu_preferences: e.target.value})}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
              rows="3"
              required
              data-testid="menu-input"
            ></textarea>

            <textarea
              placeholder="Special Requirements (optional)"
              value={formData.special_requirements}
              onChange={(e) => setFormData({...formData, special_requirements: e.target.value})}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
              rows="2"
              data-testid="requirements-input"
            ></textarea>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-3 text-lg disabled:opacity-50"
              data-testid="submit-catering-btn"
            >
              {loading ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Catering;
