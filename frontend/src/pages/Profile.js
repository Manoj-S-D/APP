import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { User, MapPin, Award, LogOut, ShoppingBag, Package } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Profile = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [loyaltyInfo, setLoyaltyInfo] = useState(null);

  useEffect(() => {
    if (token) {
      fetchLoyaltyInfo();
    }
  }, [token]);

  const fetchLoyaltyInfo = async () => {
    try {
      const response = await axios.get(`${API}/users/loyalty`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLoyaltyInfo(response.data);
    } catch (error) {
      console.error('Error fetching loyalty info:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    toast.success('Logged out successfully');
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please login to view profile</h2>
          <Link to="/auth" className="btn-primary">Login</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 md:pb-8" data-testid="profile-page">
      <div className="bg-gradient-to-r from-orange-50 to-yellow-50 py-12 px-4 mb-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Cabinet Grotesk'}}>My Profile</h1>
          <p className="text-gray-700">Manage your account and preferences</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div
            className="card p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            data-testid="profile-info-card"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-white text-2xl font-bold">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-2xl font-bold">{user.name}</h2>
                <p className="text-gray-600">{user.email}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 text-gray-700">
                <User size={20} />
                <span className="capitalize">{user.role}</span>
              </div>
              {user.phone && (
                <div className="flex items-center gap-3 text-gray-700">
                  <span>{user.phone}</span>
                </div>
              )}
            </div>

            <button
              onClick={handleLogout}
              className="mt-6 flex items-center gap-2 text-red-600 font-semibold hover:text-red-700"
              data-testid="logout-btn"
            >
              <LogOut size={20} /> Logout
            </button>
          </motion.div>

          <motion.div
            className="card p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            data-testid="loyalty-card"
          >
            <h3 className="font-bold text-xl mb-4 flex items-center gap-2">
              <Award className="text-primary" /> Loyalty Points
            </h3>
            <div className="text-center py-6">
              <div className="text-5xl font-bold text-primary mb-2">
                {loyaltyInfo?.points || 0}
              </div>
              <p className="text-gray-600">Available Points</p>
            </div>
            <p className="text-sm text-gray-600 text-center">
              Earn 1 point for every ₹100 spent
            </p>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
          <Link to="/orders" className="card p-6 hover:shadow-xl transition text-center" data-testid="orders-link">
            <ShoppingBag className="mx-auto text-primary mb-3" size={40} />
            <h3 className="font-bold text-lg">My Orders</h3>
            <p className="text-sm text-gray-600">View order history</p>
          </Link>

          <Link to="/subscriptions" className="card p-6 hover:shadow-xl transition text-center" data-testid="subscriptions-link">
            <Package className="mx-auto text-primary mb-3" size={40} />
            <h3 className="font-bold text-lg">Subscriptions</h3>
            <p className="text-sm text-gray-600">Manage meal plans</p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Profile;
