import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { Minus, Plus, Trash2, ShoppingBag, Tag, MapPin } from 'lucide-react';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import { getErrorMessage } from '../utils/errors';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Cart = () => {
  const { cart, updateQuantity, removeFromCart, clearCart, getCartTotal } = useCart();
  const { user, token } = useAuth();
  const navigate = useNavigate();
  
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [deliveryType, setDeliveryType] = useState('delivery');
  const [paymentMethod, setPaymentMethod] = useState('online');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    address_line1: '',
    city: '',
    state: '',
    pincode: '',
    phone: ''
  });

  useEffect(() => {
    if (user && token) {
      fetchAddresses();
    }
  }, [user, token]);

  const fetchAddresses = async () => {
    try {
      const response = await axios.get(`${API}/users/addresses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAddresses(response.data);
      if (response.data.length > 0) {
        const defaultAddr = response.data.find(addr => addr.is_default) || response.data[0];
        setSelectedAddress(defaultAddr);
      }
    } catch (error) {
      console.error('Error fetching addresses:', error);
    }
  };

  const applyCoupon = async () => {
    try {
      const response = await axios.post(
        `${API}/loyalty/validate-coupon`,
        { code: couponCode, order_value: getCartTotal() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDiscount(response.data.discount);
      setAppliedCoupon(response.data.coupon);
      toast.success('Coupon applied successfully!');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Invalid coupon'));
    }
  };

  const addAddress = async () => {
    try {
      await axios.post(`${API}/users/addresses`, newAddress, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Address added successfully');
      fetchAddresses();
      setShowAddressForm(false);
      setNewAddress({
        label: 'Home',
        address_line1: '',
        city: '',
        state: '',
        pincode: '',
        phone: ''
      });
    } catch (error) {
      toast.error('Failed to add address');
    }
  };

  const handlePlaceOrder = async () => {
    if (!user) {
      toast.error('Please login to place order');
      navigate('/auth');
      return;
    }

    if (deliveryType === 'delivery' && !selectedAddress) {
      toast.error('Please select a delivery address');
      return;
    }

    setLoading(true);

    try {
      const deliveryCharges = deliveryType === 'delivery' ? 40 : 0;
      const orderData = {
        items: cart.map(item => ({
          item_id: item.id,
          item_name: item.name,
          quantity: item.quantity,
          price: item.price,
          subtotal: item.price * item.quantity
        })),
        subtotal: getCartTotal(),
        discount: discount,
        delivery_charges: deliveryCharges,
        total: getCartTotal() - discount + deliveryCharges,
        delivery_address: deliveryType === 'delivery' ? selectedAddress : {},
        payment_method: paymentMethod,
        delivery_type: deliveryType,
        coupon_code: appliedCoupon?.code || null,
        notes: notes
      };

      const orderResponse = await axios.post(`${API}/orders`, orderData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (paymentMethod === 'online') {
        const paymentResponse = await axios.post(
          `${API}/payments/create-order`,
          { amount: orderData.total, order_id: orderResponse.data.id },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const cleanupOrder = async () => {
          try {
            await axios.post(
              `${API}/payments/cancel-order/${orderResponse.data.id}`,
              {},
              { headers: { Authorization: `Bearer ${token}` } }
            );
          } catch {}
        };

        const options = {
          key: paymentResponse.data.key_id,
          amount: paymentResponse.data.amount,
          currency: 'INR',
          order_id: paymentResponse.data.razorpay_order_id,
          name: 'Swaad Sadan',
          description: 'Order Payment',
          handler: async function (response) {
            try {
              await axios.post(
                `${API}/payments/verify`,
                {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  order_id: orderResponse.data.id
                },
                { headers: { Authorization: `Bearer ${token}` } }
              );
              toast.success('Payment successful! Order confirmed.');
              clearCart();
              navigate('/orders');
            } catch (e) {
              toast.error('Payment verification failed. Please contact support.');
            }
          },
          modal: {
            ondismiss: async () => {
              await cleanupOrder();
              toast('Payment cancelled. Order was not placed.', { icon: 'ℹ️' });
            }
          },
          prefill: {
            name: user.name,
            email: user.email,
            contact: selectedAddress?.phone || user.phone
          },
          theme: { color: '#EA580C' }
        };

        const razorpay = new window.Razorpay(options);
        razorpay.on('payment.failed', async () => {
          await cleanupOrder();
          toast.error('Payment failed. Order was not placed.');
        });
        razorpay.open();
      } else {
        toast.success('Order placed successfully!');
        clearCart();
        navigate('/orders');
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to place order'));
    } finally {
      setLoading(false);
    }
  };

  const subtotal = getCartTotal();
  const deliveryCharges = deliveryType === 'delivery' ? 40 : 0;
  const total = subtotal - discount + deliveryCharges;

  if (cart.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" data-testid="empty-cart">
        <div className="text-center">
          <ShoppingBag className="mx-auto text-gray-400 mb-4" size={64} />
          <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
          <p className="text-gray-600 mb-6">Add some delicious items to get started</p>
          <button onClick={() => navigate('/menu')} className="btn-primary" data-testid="browse-menu-btn">
            Browse Menu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 md:pb-8 bg-gray-50" data-testid="cart-page">
      <div className="bg-gradient-to-r from-orange-50 to-yellow-50 py-12 px-4 mb-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Cabinet Grotesk'}} data-testid="cart-title">
            Your Cart
          </h1>
          <p className="text-gray-700">{cart.length} items in your cart</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {cart.map((item) => (
              <motion.div
                key={item.id}
                className="card p-4 flex gap-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                data-testid={`cart-item-${item.id}`}
              >
                <img
                  src={item.image_url || 'https://images.unsplash.com/photo-1567337710282-00832b415979'}
                  alt={item.name}
                  className="w-24 h-24 rounded-xl object-cover"
                />
                <div className="flex-1">
                  <h3 className="font-bold text-lg mb-1">{item.name}</h3>
                  <p className="text-primary font-bold mb-2">₹{item.price}</p>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200"
                      data-testid={`decrease-qty-${item.id}`}
                    >
                      <Minus size={16} />
                    </button>
                    <span className="font-semibold w-8 text-center" data-testid={`qty-${item.id}`}>{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200"
                      data-testid={`increase-qty-${item.id}`}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="text-red-500 hover:text-red-700"
                    data-testid={`remove-item-${item.id}`}
                  >
                    <Trash2 size={20} />
                  </button>
                  <span className="font-bold text-lg">₹{item.price * item.quantity}</span>
                </div>
              </motion.div>
            ))}

            <div className="card p-4">
              <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
                <Tag size={20} /> Apply Coupon
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code"
                  className="flex-1 px-4 py-2 border-2 border-gray-200 rounded-xl focus:border-primary focus:outline-none"
                  data-testid="coupon-input"
                />
                <button onClick={applyCoupon} className="btn-primary" data-testid="apply-coupon-btn">
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <div className="mt-3 text-sm text-green-600 font-semibold" data-testid="coupon-applied">
                  ✓ Coupon "{appliedCoupon.code}" applied - ₹{discount} off
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="card p-6">
              <h3 className="font-bold text-lg mb-4">Delivery Type</h3>
              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer hover:bg-gray-50" data-testid="delivery-option">
                  <input
                    type="radio"
                    name="deliveryType"
                    value="delivery"
                    checked={deliveryType === 'delivery'}
                    onChange={(e) => setDeliveryType(e.target.value)}
                    className="w-4 h-4"
                  />
                  <span className="flex-1">Home Delivery</span>
                  <span className="text-sm text-gray-600">₹40</span>
                </label>
                <label className="flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer hover:bg-gray-50" data-testid="pickup-option">
                  <input
                    type="radio"
                    name="deliveryType"
                    value="pickup"
                    checked={deliveryType === 'pickup'}
                    onChange={(e) => setDeliveryType(e.target.value)}
                    className="w-4 h-4"
                  />
                  <span className="flex-1">Pickup</span>
                  <span className="text-sm text-green-600">Free</span>
                </label>
              </div>
            </div>

            {deliveryType === 'delivery' && (
              <div className="card p-6">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <MapPin size={20} /> Delivery Address
                </h3>
                {addresses.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {addresses.map(addr => (
                      <label key={addr.id} className="flex gap-3 p-3 border-2 rounded-xl cursor-pointer hover:bg-gray-50" data-testid={`address-${addr.id}`}>
                        <input
                          type="radio"
                          name="address"
                          checked={selectedAddress?.id === addr.id}
                          onChange={() => setSelectedAddress(addr)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="font-semibold">{addr.label}</div>
                          <div className="text-sm text-gray-600">{addr.address_line1}, {addr.city}, {addr.state} - {addr.pincode}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
                <button onClick={() => setShowAddressForm(!showAddressForm)} className="text-primary font-semibold text-sm" data-testid="add-address-btn">
                  + Add New Address
                </button>

                {showAddressForm && (
                  <div className="mt-4 space-y-3" data-testid="address-form">
                    <input
                      type="text"
                      placeholder="Address"
                      value={newAddress.address_line1}
                      onChange={(e) => setNewAddress({...newAddress, address_line1: e.target.value})}
                      className="w-full px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="City"
                        value={newAddress.city}
                        onChange={(e) => setNewAddress({...newAddress, city: e.target.value})}
                        className="px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="State"
                        value={newAddress.state}
                        onChange={(e) => setNewAddress({...newAddress, state: e.target.value})}
                        className="px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Pincode"
                        value={newAddress.pincode}
                        onChange={(e) => setNewAddress({...newAddress, pincode: e.target.value})}
                        className="px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Phone"
                        value={newAddress.phone}
                        onChange={(e) => setNewAddress({...newAddress, phone: e.target.value})}
                        className="px-4 py-2 border-2 rounded-xl focus:border-primary focus:outline-none"
                      />
                    </div>
                    <button onClick={addAddress} className="w-full btn-primary py-2">Save Address</button>
                  </div>
                )}
              </div>
            )}

            <div className="card p-6">
              <h3 className="font-bold text-lg mb-4">Payment Method</h3>
              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer hover:bg-gray-50" data-testid="payment-online">
                  <input
                    type="radio"
                    name="payment"
                    value="online"
                    checked={paymentMethod === 'online'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-4 h-4"
                  />
                  <span>Online Payment</span>
                </label>
                <label className="flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer hover:bg-gray-50" data-testid="payment-cod">
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-4 h-4"
                  />
                  <span>Cash on Delivery</span>
                </label>
              </div>
            </div>

            <div className="card p-6">
              <h3 className="font-bold text-lg mb-4">Order Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-semibold">₹{subtotal}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span className="font-semibold">-₹{discount}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Delivery Charges</span>
                  <span className="font-semibold">{deliveryCharges === 0 ? 'Free' : `₹${deliveryCharges}`}</span>
                </div>
                <div className="border-t pt-3 flex justify-between text-lg">
                  <span className="font-bold">Total</span>
                  <span className="font-bold text-primary" data-testid="total-amount">₹{total}</span>
                </div>
              </div>

              <button
                onClick={handlePlaceOrder}
                disabled={loading}
                className="w-full btn-primary py-3 mt-6 text-lg disabled:opacity-50"
                data-testid="place-order-btn"
              >
                {loading ? 'Processing...' : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
