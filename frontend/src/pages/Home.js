import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Leaf, Star, TruckIcon, Award, ChefHat, Heart } from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Home = () => {
  const [featuredItems, setFeaturedItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedItems();
  }, []);

  const fetchFeaturedItems = async () => {
    try {
      const response = await axios.get(`${API}/menu/items`);
      setFeaturedItems(response.data.filter(item => item.is_bestseller).slice(0, 4));
    } catch (error) {
      console.error('Error fetching featured items:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen" data-testid="home-page">
      <section 
        className="hero-section relative flex items-center justify-center text-center px-4 py-20 md:py-32"
        style={{
          backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.4)), url(https://static.prod-images.emergentagent.com/jobs/3033aae2-23e2-421d-ae2f-8c1d055f6d45/images/e57b19154077f0b58f25f106d6cdc83c97bb41d5d19df1c60603affaecc4a6fb.png)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
        data-testid="hero-section"
      >
        <div className="max-w-4xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full mb-6">
              <Leaf className="text-secondary" size={20} />
              <span className="text-sm font-semibold text-secondary uppercase tracking-wide">100% Pure Vegetarian</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight" style={{fontFamily: 'Cabinet Grotesk'}} data-testid="hero-title">
              Authentic Indian Vegetarian Food
            </h1>
            
            <p className="text-lg sm:text-xl text-white/90 mb-8 max-w-2xl mx-auto">
              Experience the taste of home-cooked meals with premium quality ingredients and traditional recipes
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/menu" className="btn-primary text-lg px-8 py-4" data-testid="order-now-btn">
                Order Now
              </Link>
              <Link to="/catering" className="btn-secondary text-lg px-8 py-4" data-testid="explore-catering-btn">
                Explore Catering
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-16 px-4 bg-white" data-testid="trust-section">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { icon: Leaf, title: '100% Veg', desc: 'Pure Vegetarian' },
              { icon: Award, title: 'Premium Quality', desc: 'Fresh Ingredients' },
              { icon: TruckIcon, title: 'Fast Delivery', desc: 'Hot & Fresh' },
              { icon: ChefHat, title: 'Expert Chefs', desc: 'Traditional Recipes' }
            ].map((item, index) => (
              <motion.div
                key={index}
                className="text-center"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                data-testid={`trust-item-${index}`}
              >
                <div className="inline-flex items-center justify-center w-16 h-16 bg-orange-50 rounded-full mb-4">
                  <item.icon className="text-primary" size={32} />
                </div>
                <h3 className="font-bold text-lg mb-1">{item.title}</h3>
                <p className="text-sm text-gray-600">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 px-4" data-testid="featured-dishes-section">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{fontFamily: 'Cabinet Grotesk'}}>
              Featured Dishes
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Our most loved dishes, prepared with authentic spices and traditional cooking methods
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="card p-4">
                  <div className="skeleton h-48 rounded-2xl mb-4"></div>
                  <div className="skeleton h-6 w-3/4 mb-2"></div>
                  <div className="skeleton h-4 w-full"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredItems.map((item, index) => (
                <motion.div
                  key={item.id}
                  className="card overflow-hidden"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  data-testid={`featured-item-${index}`}
                >
                  <div className="h-48 overflow-hidden">
                    <img 
                      src={item.image_url || 'https://images.unsplash.com/photo-1567337710282-00832b415979'} 
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="badge badge-veg">
                        <Leaf size={12} /> Veg
                      </span>
                      <span className="badge badge-bestseller">
                        <Star size={12} /> Bestseller
                      </span>
                    </div>
                    <h3 className="font-bold text-lg mb-1">{item.name}</h3>
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{item.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-bold text-primary">₹{item.price}</span>
                      <Link to="/menu" className="text-sm font-semibold text-primary hover:text-primary-hover">
                        View Menu →
                      </Link>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          <div className="text-center mt-12">
            <Link to="/menu" className="btn-primary px-8 py-3" data-testid="view-full-menu-btn">
              View Full Menu
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 px-4 bg-gradient-to-br from-orange-50 to-yellow-50" data-testid="services-section">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{fontFamily: 'Cabinet Grotesk'}}>
              Our Services
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Link to="/catering" className="card p-8 text-center hover:shadow-xl transition" data-testid="catering-card">
              <div className="h-48 mb-6 rounded-2xl overflow-hidden">
                <img 
                  src="https://static.prod-images.emergentagent.com/jobs/3033aae2-23e2-421d-ae2f-8c1d055f6d45/images/c216ef4cb8ec0bd66c5a5e8b7b0eef4643e8e2d4b2ad811f1403912d153adc99.png"
                  alt="Event Catering"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="text-2xl font-bold mb-3">Event Catering</h3>
              <p className="text-gray-600 mb-4">
                Professional catering services for weddings, corporate events, and celebrations
              </p>
              <span className="text-primary font-semibold">Learn More →</span>
            </Link>

            <Link to="/health-box" className="card p-8 text-center hover:shadow-xl transition" data-testid="health-box-card">
              <div className="h-48 mb-6 rounded-2xl overflow-hidden">
                <img 
                  src="https://static.prod-images.emergentagent.com/jobs/3033aae2-23e2-421d-ae2f-8c1d055f6d45/images/e0f44e8bb6aac2166bef8b86796956a1cf64504bc23be63b361bd75b13cd1ad1.png"
                  alt="Health Box"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="text-2xl font-bold mb-3">Health Box</h3>
              <p className="text-gray-600 mb-4">
                Nutrition-focused meal subscriptions for weight loss, muscle gain, and healthy living
              </p>
              <span className="text-primary font-semibold">Explore Plans →</span>
            </Link>

            <Link to="/franchise" className="card p-8 text-center hover:shadow-xl transition" data-testid="franchise-card">
              <div className="h-48 mb-6 rounded-2xl overflow-hidden">
                <img 
                  src="https://images.unsplash.com/photo-1622021142947-da7dedc7c39a"
                  alt="Franchise"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="text-2xl font-bold mb-3">Franchise</h3>
              <p className="text-gray-600 mb-4">
                Join our growing family and start your own Swaad Sadan franchise
              </p>
              <span className="text-primary font-semibold">Apply Now →</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 px-4 bg-secondary text-white" data-testid="cta-section">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{fontFamily: 'Cabinet Grotesk'}}>
            Ready to Experience Authentic Flavors?
          </h2>
          <p className="text-lg mb-8 text-white/90">
            Order now and get 50% off on your first order with code FIRST50
          </p>
          <Link to="/menu" className="inline-block bg-white text-secondary px-8 py-4 rounded-full font-bold hover:bg-gray-100 transition" data-testid="cta-order-btn">
            Order Now
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
