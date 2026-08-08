import { useEffect, useState } from 'react';
import { Users, Store, Package, ShoppingBag, DollarSign, Star, Tag, AlertCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { adminAPI } from '@/services/api';
import toast from 'react-hot-toast';

const COLORS = ['#2563EB', '#7C3AED', '#F59E0B', '#10B981', '#EF4444'];

export function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getDashboard()
      .then((res) => setStats(res.data))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  const statCards = [
    { label: 'Total Revenue', value: `$${stats?.totalRevenue?.toLocaleString()}`, icon: DollarSign, color: 'bg-green-50 text-green-600' },
    { label: 'Total Users', value: stats?.totalUsers, icon: Users, color: 'bg-blue-50 text-blue-600' },
    { label: 'Total Vendors', value: stats?.totalVendors, icon: Store, color: 'bg-purple-50 text-purple-600' },
    { label: 'Pending Vendors', value: stats?.pendingVendors, icon: AlertCircle, color: 'bg-yellow-50 text-yellow-600' },
    { label: 'Total Products', value: stats?.totalProducts, icon: Package, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Total Orders', value: stats?.totalOrders, icon: ShoppingBag, color: 'bg-pink-50 text-pink-600' },
    { label: 'Categories', value: stats?.totalCategories, icon: Tag, color: 'bg-teal-50 text-teal-600' },
    { label: 'Total Reviews', value: stats?.totalReviews, icon: Star, color: 'bg-orange-50 text-orange-600' },
  ];

  const monthlyData = stats?.monthlyRevenue?.map((m) => ({
    month: `${m._id.month}/${m._id.year}`,
    revenue: m.revenue,
    orders: m.orders,
  })) || [];

  const ordersByStatus = stats?.ordersByStatus?.map((s) => ({
    name: s._id,
    value: s.count,
  })) || [];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Marketplace Overview</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((stat, i) => (
          <div key={i} className="card p-5 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.color}`}>
              <stat.icon size={24} />
            </div>
            <div>
              <p className="text-xl font-bold">{stat.value}</p>
              <p className="text-xs text-gray-500">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="card p-6">
          <h2 className="font-bold mb-4">Monthly Revenue</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="revenue" fill="#2563EB" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6">
          <h2 className="font-bold mb-4">Orders by Status</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={ordersByStatus} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                {ordersByStatus.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Vendors & Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h2 className="font-bold mb-4">Top Vendors</h2>
          <div className="space-y-3">
            {stats?.topVendors?.map((v, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div>
                  <p className="font-medium text-sm">{v.vendor?.storeName || v.vendor?.name}</p>
                  <p className="text-xs text-gray-500">{v.orders} orders</p>
                </div>
                <span className="font-bold text-green-600">${v.revenue.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-bold mb-4">Top Products</h2>
          <div className="space-y-3">
            {stats?.topProducts?.map((p, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div>
                  <p className="font-medium text-sm">{p.name}</p>
                  <p className="text-xs text-gray-500">{p.totalSold} sold</p>
                </div>
                <span className="font-bold text-green-600">${p.revenue.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}