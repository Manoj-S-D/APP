import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { Utensils, User, ShoppingCart, Menu, X, LogOut } from 'lucide-react';
import NotificationBell from './NotificationBell';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { getCartCount } = useCart();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="sticky-nav" data-testid="main-navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
            <Utensils className="text-primary" size={32} strokeWidth={2.5} />
            <span className="text-2xl font-bold" style={{fontFamily: 'Cabinet Grotesk'}}>Swaad Sadan</span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <Link to="/menu" className="text-gray-700 hover:text-primary font-medium transition" data-testid="menu-link">Menu</Link>
            <Link to="/catering" className="text-gray-700 hover:text-primary font-medium transition" data-testid="catering-link">Catering</Link>
            <Link to="/health-box" className="text-gray-700 hover:text-primary font-medium transition" data-testid="health-box-link">Health Box</Link>
            <Link to="/franchise" className="text-gray-700 hover:text-primary font-medium transition" data-testid="franchise-link">Franchise</Link>
            
            <Link to="/cart" className="relative" data-testid="cart-icon-link">
              <ShoppingCart className="text-gray-700 hover:text-primary transition" size={24} />
              {getCartCount() > 0 && (
                <span className="absolute -top-2 -right-2 bg-primary text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center" data-testid="cart-count">
                  {getCartCount()}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center gap-3">
                <NotificationBell />
                <Link to={user.role === 'admin' ? '/admin' : user.role === 'delivery' ? '/delivery' : '/profile'} className="text-gray-700 hover:text-primary font-medium" data-testid="profile-link">
                  <User size={24} />
                </Link>
                <button onClick={handleLogout} className="text-gray-700 hover:text-red-600" data-testid="logout-button">
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <Link to="/auth" className="btn-primary" data-testid="login-button">Login</Link>
            )}
          </div>

          <button 
            className="md:hidden" 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="mobile-menu-toggle"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t" data-testid="mobile-menu">
          <div className="px-4 py-3 space-y-3">
            <Link to="/menu" className="block py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>Menu</Link>
            <Link to="/catering" className="block py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>Catering</Link>
            <Link to="/health-box" className="block py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>Health Box</Link>
            <Link to="/franchise" className="block py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>Franchise</Link>
            {user && (
              <Link to="/profile" className="block py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>Profile</Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
