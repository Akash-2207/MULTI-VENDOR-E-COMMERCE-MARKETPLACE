import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Truck, CheckCircle, XCircle } from 'lucide-react';
import { orderAPI } from '@/services/api';
import toast from 'react-hot-toast';

const statusIcons = {
  Processing: { icon: Package, color: 'text-yellow-500 bg-yellow-50' },
  Shipped: { icon: Truck, color: 'text-blue-500 bg-blue-50' },
  Delivered: { icon: CheckCircle, color: 'text-green-500 bg-green-50' },
  Cancelled: { icon: XCircle, color: 'text-red-500 bg-red-50' },
};

export function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderAPI.getMyOrders()
      .then((res) => setOrders(res.data.orders || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">My Orders</h1>
      {orders.length === 0 ? (
        <div className="text-center py-16">
          <Package size={60} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 mb-4">No orders yet</p>
          <Link to="/shop" className="text-primary font-medium hover:underline">Start Shopping</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const status = statusIcons[order.status] || statusIcons.Processing;
            return (
              <div key={order._id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <p className="text-sm text-gray-500">Order #{order._id.slice(-8).toUpperCase()}</p>
                    <p className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${status.color}`}>
                    <status.icon size={14} /> {order.status}
                  </span>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-2 mb-4">
                  {order.items.map((item, i) => (
                    <img key={i} src={item.image} alt={item.name} className="w-16 h-16 object-cover rounded-lg shrink-0" />
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-primary">${order.totalPrice.toFixed(2)}</span>
                  <Link to={`/dashboard/orders/${order._id}`} className="text-primary text-sm font-medium hover:underline">
                    View Details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}