import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import Navbar from './components/Navbar';
import BottomNav from './components/BottomNav';
import Footer from './components/Footer';
import Home from './pages/Home';
import Menu from './pages/Menu';
import Cart from './pages/Cart';
import Auth from './pages/Auth';
import MyOrders from './pages/MyOrders';
import Profile from './pages/Profile';
import HealthBox from './pages/HealthBox';
import Catering from './pages/Catering';
import Franchise from './pages/Franchise';
import Subscriptions from './pages/Subscriptions';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminOrders from './pages/admin/AdminOrders';
import AdminCatering from './pages/admin/AdminCatering';
import AdminFranchise from './pages/admin/AdminFranchise';
import AdminPlans from './pages/admin/AdminPlans';
import KitchenDisplay from './pages/admin/KitchenDisplay';
import OrderHistory from './pages/admin/OrderHistory';
import NotificationsPage from './pages/admin/NotificationsPage';
import BusinessSettings from './pages/admin/BusinessSettings';
import DeliveryPortal from './pages/DeliveryPortal';
import OrderTracking from './pages/OrderTracking';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <div className="App">
            <Navbar />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/menu" element={<Menu />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/orders" element={<MyOrders />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/health-box" element={<HealthBox />} />
              <Route path="/catering" element={<Catering />} />
              <Route path="/franchise" element={<Franchise />} />
              <Route path="/subscriptions" element={<Subscriptions />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/orders" element={<AdminOrders />} />
              <Route path="/admin/catering" element={<AdminCatering />} />
              <Route path="/admin/franchise" element={<AdminFranchise />} />
              <Route path="/admin/plans" element={<AdminPlans />} />
              <Route path="/admin/kitchen" element={<KitchenDisplay />} />
              <Route path="/admin/history" element={<OrderHistory />} />
              <Route path="/admin/notifications" element={<NotificationsPage />} />
              <Route path="/admin/settings" element={<BusinessSettings />} />
              <Route path="/delivery" element={<DeliveryPortal />} />
              <Route path="/track/:orderId" element={<OrderTracking />} />
            </Routes>
            <Footer />
            <BottomNav />
            <Toaster position="top-center" />
          </div>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
