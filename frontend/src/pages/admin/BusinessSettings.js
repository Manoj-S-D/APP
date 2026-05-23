import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Save, Building2, FileText } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const BusinessSettings = () => {
  const { user, token, loading: authLoading } = useAuth();
  const [settings, setSettings] = useState({
    business_name: '',
    gstin: '',
    address: '',
    phone: '',
    email: '',
    pan: '',
    state_code: '27',
    gst_rate: 5.0
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (token) fetchSettings();
  }, [token]);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/invoices/settings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSettings({ ...settings, ...response.data });
    } catch (error) {
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/invoices/settings`, settings, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Settings saved successfully');
    } catch (error) {
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="text-lg">Loading...</div></div>;
  if (!user || (user.role !== 'admin' && user.role !== 'manager')) return <Navigate to="/" />;

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8" data-testid="settings-page">
      <div className="bg-white border-b py-6 px-4 mb-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold flex items-center gap-2" style={{fontFamily: 'Cabinet Grotesk'}}>
            <Building2 className="text-primary" /> Business Settings
          </h1>
          <p className="text-gray-600 mt-1">Configure invoice and GST details</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4">
        {loading ? (
          <div className="card p-8"><div className="skeleton h-64 w-full"></div></div>
        ) : (
          <div className="card p-6">
            <h2 className="font-bold text-xl mb-4 flex items-center gap-2 pb-3 border-b">
              <FileText size={20} /> Invoice Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold mb-1">Legal Business Name *</label>
                <input
                  type="text"
                  value={settings.business_name}
                  onChange={(e) => setSettings({...settings, business_name: e.target.value})}
                  placeholder="Swaad Sadan Foods Pvt Ltd"
                  className="w-full px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none"
                  data-testid="business-name-input"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-semibold mb-1">
                  GSTIN <span className="text-xs text-gray-500">(15 characters, can update later)</span>
                </label>
                <input
                  type="text"
                  value={settings.gstin}
                  onChange={(e) => setSettings({...settings, gstin: e.target.value.toUpperCase()})}
                  placeholder="27ABCDE1234F1Z5"
                  maxLength={15}
                  className="w-full px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none uppercase font-mono"
                  data-testid="gstin-input"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">PAN Number</label>
                <input
                  type="text"
                  value={settings.pan}
                  onChange={(e) => setSettings({...settings, pan: e.target.value.toUpperCase()})}
                  placeholder="ABCDE1234F"
                  maxLength={10}
                  className="w-full px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none uppercase font-mono"
                  data-testid="pan-input"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">State Code</label>
                <input
                  type="text"
                  value={settings.state_code}
                  onChange={(e) => setSettings({...settings, state_code: e.target.value})}
                  placeholder="27 (Maharashtra)"
                  maxLength={2}
                  className="w-full px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none"
                  data-testid="state-code-input"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-semibold mb-1">Registered Address *</label>
                <textarea
                  value={settings.address}
                  onChange={(e) => setSettings({...settings, address: e.target.value})}
                  placeholder="Full registered address"
                  rows="2"
                  className="w-full px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none"
                  data-testid="address-input"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Contact Phone</label>
                <input
                  type="tel"
                  value={settings.phone}
                  onChange={(e) => setSettings({...settings, phone: e.target.value})}
                  placeholder="+91 98765 43210"
                  className="w-full px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none"
                  data-testid="phone-input"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Contact Email</label>
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) => setSettings({...settings, email: e.target.value})}
                  placeholder="hello@swaadsadan.com"
                  className="w-full px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none"
                  data-testid="email-input"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">
                  GST Rate <span className="text-xs text-gray-500">(% on food)</span>
                </label>
                <select
                  value={settings.gst_rate}
                  onChange={(e) => setSettings({...settings, gst_rate: Number(e.target.value)})}
                  className="w-full px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none"
                  data-testid="gst-rate-select"
                >
                  <option value={0}>0% (Exempt)</option>
                  <option value={5}>5% (Restaurant - without ITC)</option>
                  <option value={12}>12%</option>
                  <option value={18}>18%</option>
                  <option value={28}>28%</option>
                </select>
              </div>
            </div>

            <div className="mt-6 p-4 bg-orange-50 rounded-xl text-sm text-gray-700">
              <strong>Note:</strong> Invoices for intra-state orders show CGST + SGST (split equally). Inter-state orders show IGST. GST rate of 5% (without ITC) is standard for restaurant services in India.
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full btn-primary mt-6 py-3 flex items-center justify-center gap-2 disabled:opacity-50"
              data-testid="save-settings-btn"
            >
              <Save size={18} /> {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BusinessSettings;
