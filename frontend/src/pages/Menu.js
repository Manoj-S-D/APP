import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Leaf, Plus, Heart } from 'lucide-react';
import axios from 'axios';
import { useCart } from '../contexts/CartContext';
import { toast } from 'react-hot-toast';
import { ReviewSummary } from '../components/Reviews';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Menu = () => {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();

  useEffect(() => {
    fetchMenuData();
  }, []);

  const fetchMenuData = async () => {
    try {
      const [categoriesRes, itemsRes] = await Promise.all([
        axios.get(`${API}/menu/categories`),
        axios.get(`${API}/menu/items`)
      ]);
      setCategories(categoriesRes.data);
      setItems(itemsRes.data);
    } catch (error) {
      console.error('Error fetching menu:', error);
      toast.error('Failed to load menu');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = selectedCategory
    ? items.filter(item => item.category_id === selectedCategory)
    : items;

  return (
    <div className="min-h-screen pb-24 md:pb-8" data-testid="menu-page">
      <div className="bg-gradient-to-r from-orange-50 to-yellow-50 py-12 px-4 mb-8">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4" style={{fontFamily: 'Cabinet Grotesk'}} data-testid="menu-title">
            Our Menu
          </h1>
          <p className="text-gray-700 text-lg">Discover our delicious vegetarian offerings</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-8 overflow-x-auto scrollbar-hide">
          <div className="flex gap-3 pb-2">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-6 py-2 rounded-full font-semibold whitespace-nowrap transition ${
                selectedCategory === null
                  ? 'bg-primary text-white'
                  : 'bg-white border-2 border-gray-200 text-gray-700 hover:border-primary'
              }`}
              data-testid="category-all"
            >
              All Items
            </button>
            {categories.map(category => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`px-6 py-2 rounded-full font-semibold whitespace-nowrap transition ${
                  selectedCategory === category.id
                    ? 'bg-primary text-white'
                    : 'bg-white border-2 border-gray-200 text-gray-700 hover:border-primary'
                }`}
                data-testid={`category-${category.name.toLowerCase().replace(/\s+/g, '-')}`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="card p-4">
                <div className="skeleton h-48 rounded-2xl mb-4"></div>
                <div className="skeleton h-6 w-3/4 mb-2"></div>
                <div className="skeleton h-4 w-full mb-2"></div>
                <div className="skeleton h-4 w-1/2"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item, index) => (
              <motion.div
                key={item.id}
                className="card overflow-hidden"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                data-testid={`menu-item-${item.id}`}
              >
                <div className="relative h-48">
                  <img 
                    src={item.image_url || 'https://images.unsplash.com/photo-1567337710282-00832b415979'} 
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  {item.is_bestseller && (
                    <span className="absolute top-2 right-2 badge badge-bestseller">
                      Bestseller
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="badge badge-veg">
                      <Leaf size={12} /> Veg
                    </span>
                    {item.is_health && (
                      <span className="badge badge-health">
                        <Heart size={12} /> Healthy
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-lg mb-1">{item.name}</h3>
                  <ReviewSummary itemId={item.id} />
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2 mt-1">{item.description}</p>
                  
                  {item.calories && (
                    <div className="text-xs text-gray-500 mb-3">
                      {item.calories} cal | Protein: {item.protein}g | Carbs: {item.carbs}g
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-bold text-primary">₹{item.price}</span>
                    <button
                      onClick={() => addToCart(item)}
                      className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-full font-semibold hover:bg-primary-hover transition"
                      data-testid={`add-to-cart-${item.id}`}
                    >
                      <Plus size={16} /> Add
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {filteredItems.length === 0 && !loading && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No items found in this category</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Menu;
