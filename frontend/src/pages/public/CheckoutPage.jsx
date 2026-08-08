import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { CreditCard, Banknote, Smartphone } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { orderAPI } from '@/services/api';
import toast from 'react-hot-toast';

export function CheckoutPage() {
  const { cart, cartTotal, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      street: user?.address?.street || '',
      city: user?.address?.city || '',
      state: user?.address?.state || '',
      zipCode: user?.address?.zipCode || '',
      country: user?.address?.country || '',
    },
  });

  const shipping = cartTotal > 500 ? 0 : 50;
  const tax = Math.round(cartTotal * 0.08 * 100) / 100;
  const total = cartTotal + shipping + tax;

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      const orderData = {
        items: cart.map((item) => ({ product: item._id, quantity: item.quantity })),
        shippingAddress: formData,
        paymentMethod: formData.paymentMethod,
      };
      const res = await orderAPI.create(orderData);
      clearCart();
      toast.success('Order placed successfully!');
      navigate('/order-success', { state: { orderId: res.data._id } });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    navigate('/cart');
    return null;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8">Checkout</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Shipping & Payment */}
        <div className="lg:col-span-2 space-y-6">
          {/* Shipping Address */}
          <div className="card p-6">
            <h2 className="text-lg font-bold mb-4">Shipping Address</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">Street Address *</label>
                <input {...register('street', { required: 'Street is required' })} className="input-field" placeholder="123 Main St" />
                {errors.street && <p className="text-red-500 text-sm mt-1">{errors.street.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">City *</label>
                <input {...register('city', { required: 'City is required' })} className="input-field" placeholder="New York" />
                {errors.city && <p className="text-red-500 text-sm mt-1">{errors.city.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">State *</label>
                <input {...register('state', { required: 'State is required' })} className="input-field" placeholder="NY" />
                {errors.state && <p className="text-red-500 text-sm mt-1">{errors.state.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">ZIP Code *</label>
                <input {...register('zipCode', { required: 'ZIP is required' })} className="input-field" placeholder="10001" />
                {errors.zipCode && <p className="text-red-500 text-sm mt-1">{errors.zipCode.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Country *</label>
                <input {...register('country', { required: 'Country is required' })} className="input-field" placeholder="United States" />
                {errors.country && <p className="text-red-500 text-sm mt-1">{errors.country.message}</p>}
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="card p-6">
            <h2 className="text-lg font-bold mb-4">Payment Method</h2>
            <div className="space-y-3">
              {[
                { value: 'COD', label: 'Cash on Delivery', icon: Banknote },
                { value: 'Card', label: 'Credit/Debit Card (Simulated)', icon: CreditCard },
                { value: 'UPI', label: 'UPI Payment (Simulated)', icon: Smartphone },
              ].map((method) => (
                <label key={method.value} className="flex items-center gap-3 p-4 border rounded-lg cursor-pointer hover:border-primary transition-colors has-[:checked]:border-primary has-[:checked]:bg-blue-50 dark:has-[:checked]:bg-blue-900/20">
                  <input
                    type="radio"
                    value={method.value}
                    {...register('paymentMethod', { required: 'Select payment method' })}
                    className="w-4 h-4 text-primary"
                  />
                  <method.icon size={20} className="text-gray-500" />
                  <span className="font-medium">{method.label}</span>
                </label>
              ))}
            </div>
            {errors.paymentMethod && <p className="text-red-500 text-sm mt-2">{errors.paymentMethod.message}</p>}
          </div>
        </div>

        {/* Order Summary */}
        <div className="card p-6 h-fit sticky top-24">
          <h2 className="text-lg font-bold mb-4">Order Summary</h2>
          <div className="space-y-3 mb-4 max-h-60 overflow-y-auto">
            {cart.map((item) => (
              <div key={item._id} className="flex gap-3">
                <img src={item.images?.[0]} alt={item.name} className="w-12 h-12 object-cover rounded-lg" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.name}</p>
                  <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                </div>
                <span className="text-sm font-medium">${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t pt-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span>${cartTotal.toFixed(2)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Shipping</span><span>{shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Tax</span><span>${tax.toFixed(2)}</span></div>
            <div className="flex justify-between text-base font-bold border-t pt-2"><span>Total</span><span className="text-primary">${total.toFixed(2)}</span></div>
          </div>
          <Button type="submit" loading={loading} className="w-full mt-6">
            Place Order
          </Button>
        </div>
      </form>
    </div>
  );
}