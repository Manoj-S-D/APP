import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, UtensilsCrossed, ShoppingCart, User } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';

const BottomNav = () => {
  const location = useLocation();
  const { getCartCount } = useCart();
  const { user } = useAuth();

  const navItems = [
    { path: '/', icon: Home, label: 'Home', testId: 'bottom-nav-home' },
    { path: '/menu', icon: UtensilsCrossed, label: 'Menu', testId: 'bottom-nav-menu' },
    { path: '/cart', icon: ShoppingCart, label: 'Cart', testId: 'bottom-nav-cart', badge: getCartCount() },
    { path: user ? '/profile' : '/auth', icon: User, label: user ? 'Profile' : 'Login', testId: 'bottom-nav-profile' },
  ];

  return (
    <div className="bottom-nav md:hidden" data-testid="bottom-navigation">
      <div className="flex justify-around items-center max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className="flex flex-col items-center gap-1 relative"
              data-testid={item.testId}
            >
              <div className="relative">
                <Icon 
                  size={24} 
                  className={isActive ? 'text-primary' : 'text-gray-500'}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                {item.badge > 0 && (
                  <span className="absolute -top-2 -right-2 bg-primary text-white text-xs font-bold rounded-full w-4 h-4 flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className={`text-xs font-semibold ${isActive ? 'text-primary' : 'text-gray-500'}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;
