import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Plus, Edit2, Trash2, Save, X } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { getErrorMessage } from '../../utils/errors';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const emptyPlan = {
  name: '',
  description: '',
  duration: 'monthly',
  price: '',
  meals_per_day: 1,
  is_health_box: false,
  allows_nonveg: false,
  goal_type: '',
  features: []
};

const AdminPlans = () => {
  const { user, token, loading: authLoading } = useAuth();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(emptyPlan);
  const [featureInput, setFeatureInput] = useState('');

  useEffect(() => {
    if (token) fetchPlans();
  }, [token]);

  const fetchPlans = async () => {
    try {
      const response = await axios.get(`${API}/subscriptions/admin/plans`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPlans(response.data);
    } catch (error) {
      toast.error('Failed to fetch plans');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.price) {
      toast.error('Name and price are required');
      return;
    }

    try {
      const payload = {
        ...formData,
        price: Number(formData.price),
        meals_per_day: Number(formData.meals_per_day),
        features: formData.features.filter(f => f.trim())
      };

      if (editingId) {
        await axios.put(`${API}/subscriptions/plans/${editingId}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Plan updated');
      } else {
        await axios.post(`${API}/subscriptions/plans`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Plan created');
      }
      
      setShowForm(false);
      setEditingId(null);
      setFormData(emptyPlan);
      fetchPlans();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Operation failed'));
    }
  };

  const handleEdit = (plan) => {
    setFormData({
      name: plan.name,
      description: plan.description,
      duration: plan.duration,
      price: plan.price,
      meals_per_day: plan.meals_per_day,
      is_health_box: plan.is_health_box,
      allows_nonveg: plan.allows_nonveg || false,
      goal_type: plan.goal_type || '',
      features: plan.features || []
    });
    setEditingId(plan.id);
    setShowForm(true);
  };

  const handleDelete = async (planId) => {
    if (!window.confirm('Deactivate this plan?')) return;
    try {
      await axios.delete(`${API}/subscriptions/plans/${planId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Plan deactivated');
      fetchPlans();
    } catch (error) {
      toast.error('Failed to deactivate');
    }
  };

  const addFeature = () => {
    if (featureInput.trim()) {
      setFormData({...formData, features: [...formData.features, featureInput.trim()]});
      setFeatureInput('');
    }
  };

  const removeFeature = (idx) => {
    setFormData({...formData, features: formData.features.filter((_, i) => i !== idx)});
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="text-lg">Loading...</div></div>;
  if (!user || (user.role !== 'admin' && user.role !== 'manager')) return <Navigate to="/" />;

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8" data-testid="admin-plans-page">
      <div className="bg-white border-b py-6 px-4 mb-8">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold" style={{fontFamily: 'Cabinet Grotesk'}}>Subscription Plans</h1>
            <p className="text-gray-600 mt-1">Manage all meal plans and Health Box programs</p>
          </div>
          <button 
            onClick={() => { setFormData(emptyPlan); setEditingId(null); setShowForm(true); }}
            className="btn-primary flex items-center gap-2"
            data-testid="add-plan-btn"
          >
            <Plus size={18} /> Add New Plan
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4">
        {showForm && (
          <div className="card p-6 mb-6" data-testid="plan-form">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">{editingId ? 'Edit Plan' : 'New Plan'}</h2>
              <button onClick={() => { setShowForm(false); setEditingId(null); }} className="text-gray-500 hover:text-red-500">
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                placeholder="Plan Name"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="px-4 py-2 border-2 rounded-xl"
                data-testid="plan-name-input"
              />
              <input
                type="number"
                placeholder="Price (₹)"
                value={formData.price}
                onChange={(e) => setFormData({...formData, price: e.target.value})}
                className="px-4 py-2 border-2 rounded-xl"
                data-testid="plan-price-input"
              />
              <select
                value={formData.duration}
                onChange={(e) => setFormData({...formData, duration: e.target.value})}
                className="px-4 py-2 border-2 rounded-xl"
                data-testid="plan-duration-select"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="6-month">6-Month</option>
                <option value="yearly">Yearly</option>
              </select>
              <input
                type="number"
                placeholder="Meals per day"
                value={formData.meals_per_day}
                onChange={(e) => setFormData({...formData, meals_per_day: e.target.value})}
                className="px-4 py-2 border-2 rounded-xl"
                data-testid="plan-meals-input"
              />
            </div>

            <textarea
              placeholder="Description"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="w-full mt-4 px-4 py-2 border-2 rounded-xl"
              rows="2"
              data-testid="plan-description-input"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.is_health_box}
                  onChange={(e) => setFormData({...formData, is_health_box: e.target.checked})}
                  data-testid="is-health-box-checkbox"
                />
                <span>Is Health Box Plan</span>
              </label>
              
              {formData.is_health_box && (
                <>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.allows_nonveg}
                      onChange={(e) => setFormData({...formData, allows_nonveg: e.target.checked})}
                      data-testid="allows-nonveg-checkbox"
                    />
                    <span>Allows Non-Veg (separate kitchen)</span>
                  </label>
                  <select
                    value={formData.goal_type}
                    onChange={(e) => setFormData({...formData, goal_type: e.target.value})}
                    className="px-4 py-2 border-2 rounded-xl"
                    data-testid="goal-type-select"
                  >
                    <option value="">Select Goal Type</option>
                    <option value="weight_loss">Weight Loss</option>
                    <option value="muscle_gain">Muscle Gain</option>
                    <option value="general_health">General Health</option>
                    <option value="diabetic_friendly">Diabetic Friendly</option>
                  </select>
                </>
              )}
            </div>

            <div className="mt-4">
              <label className="block text-sm font-semibold mb-2">Features</label>
              <div className="flex gap-2 mb-2">
                <input
                  placeholder="Add feature"
                  value={featureInput}
                  onChange={(e) => setFeatureInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature())}
                  className="flex-1 px-4 py-2 border-2 rounded-xl"
                  data-testid="feature-input"
                />
                <button onClick={addFeature} className="btn-primary py-2 px-4">Add</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.features.map((f, idx) => (
                  <span key={idx} className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-sm flex items-center gap-1">
                    {f}
                    <button onClick={() => removeFeature(idx)} className="text-red-500"><X size={12} /></button>
                  </span>
                ))}
              </div>
            </div>

            <button onClick={handleSubmit} className="btn-primary w-full mt-6 py-3 flex items-center justify-center gap-2" data-testid="save-plan-btn">
              <Save size={18} /> {editingId ? 'Update Plan' : 'Create Plan'}
            </button>
          </div>
        )}

        {loading ? (
          <div className="card p-6"><div className="skeleton h-32 w-full"></div></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plans.map(plan => (
              <div key={plan.id} className={`card p-6 ${!plan.is_active ? 'opacity-50' : ''}`} data-testid={`plan-card-${plan.id}`}>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-lg">{plan.name}</h3>
                    {plan.is_health_box && <span className="badge badge-health text-xs">Health Box</span>}
                    {plan.allows_nonveg && <span className="ml-2 text-xs text-red-600">Non-veg available</span>}
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => handleEdit(plan)} className="text-blue-500 hover:text-blue-700 p-1" data-testid={`edit-${plan.id}`}>
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDelete(plan.id)} className="text-red-500 hover:text-red-700 p-1" data-testid={`delete-${plan.id}`}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-3">{plan.description}</p>
                <div className="text-2xl font-bold text-primary mb-2">₹{plan.price}<span className="text-sm text-gray-500">/{plan.duration}</span></div>
                <div className="text-xs text-gray-500 mb-3">{plan.meals_per_day} meal(s)/day</div>
                {plan.features && plan.features.length > 0 && (
                  <ul className="text-xs space-y-1">
                    {plan.features.slice(0, 3).map((f, i) => (
                      <li key={i} className="flex items-center gap-1 text-gray-600">
                        <span className="text-green-500">✓</span> {f}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPlans;
