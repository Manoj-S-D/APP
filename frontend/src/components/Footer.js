import React from 'react';
import { Link } from 'react-router-dom';
import { Utensils, Mail, Phone, MapPin, Facebook, Instagram, Twitter } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-secondary text-white pt-12 pb-6 px-4 hidden md:block" data-testid="footer" style={{backgroundColor: '#14532D'}}>
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div>
            <Link to="/" className="flex items-center gap-2 mb-4">
              <Utensils size={32} />
              <span className="text-2xl font-bold" style={{fontFamily: 'Cabinet Grotesk'}}>Swaad Sadan</span>
            </Link>
            <p className="text-white/80 text-sm">
              Premium vegetarian food crafted with love and tradition. Bringing authentic Indian flavors to your doorstep.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-lg mb-4" style={{fontFamily: 'Cabinet Grotesk'}}>Quick Links</h3>
            <ul className="space-y-2 text-sm text-white/80">
              <li><Link to="/menu" className="hover:text-yellow-300">Menu</Link></li>
              <li><Link to="/catering" className="hover:text-yellow-300">Catering</Link></li>
              <li><Link to="/health-box" className="hover:text-yellow-300">Health Box</Link></li>
              <li><Link to="/franchise" className="hover:text-yellow-300">Franchise</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-lg mb-4" style={{fontFamily: 'Cabinet Grotesk'}}>Contact</h3>
            <ul className="space-y-2 text-sm text-white/80">
              <li className="flex items-center gap-2"><Phone size={16} /> +91 98765 43210</li>
              <li className="flex items-center gap-2"><Mail size={16} /> hello@swaadsadan.com</li>
              <li className="flex items-start gap-2"><MapPin size={16} className="mt-1" /> Mumbai, Maharashtra</li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-lg mb-4" style={{fontFamily: 'Cabinet Grotesk'}}>Follow Us</h3>
            <div className="flex gap-3">
              <a href="#" className="bg-white/10 p-2 rounded-full hover:bg-white/20"><Facebook size={20} /></a>
              <a href="#" className="bg-white/10 p-2 rounded-full hover:bg-white/20"><Instagram size={20} /></a>
              <a href="#" className="bg-white/10 p-2 rounded-full hover:bg-white/20"><Twitter size={20} /></a>
            </div>
            <p className="text-sm text-white/80 mt-4">
              <strong>100% Pure Vegetarian</strong><br/>
              <span className="text-xs">Non-veg meals available exclusively in Health Box (prepared in separate kitchen facilities)</span>
            </p>
          </div>
        </div>

        <div className="border-t border-white/20 pt-6 text-center text-sm text-white/70">
          © 2026 Swaad Sadan. All rights reserved. Made with ❤ in India.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
