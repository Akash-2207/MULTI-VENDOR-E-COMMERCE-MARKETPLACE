import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';
import { Button } from '@/components/common/Button';

export function OrderSuccessPage() {
  const location = useLocation();
  const orderId = location.state?.orderId;

  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', duration: 0.6 }}
      >
        <CheckCircle2 size={80} className="mx-auto text-green-500 mb-6" />
      </motion.div>
      <h1 className="text-3xl font-bold mb-3">Order Placed Successfully!</h1>
      <p className="text-gray-500 mb-2">Thank you for your purchase</p>
      {orderId && <p className="text-sm text-gray-400 mb-8">Order ID: {orderId}</p>}
      
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link to="/dashboard/orders">
          <Button><Package size={18} /> Track Order</Button>
        </Link>
        <Link to="/shop">
          <Button variant="outline">Continue Shopping <ArrowRight size={18} /></Button>
        </Link>
      </div>
    </div>
  );
}