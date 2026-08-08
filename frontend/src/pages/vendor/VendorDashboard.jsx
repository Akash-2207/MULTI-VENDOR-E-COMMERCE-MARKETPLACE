import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingBag, BarChart3, LogOut, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function VendorDashboard() {
  const { user, logout } = useAuth();
  const location = useLocation();

  if (user && !user.isApproved) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <AlertTriangle size={60} className="mx-auto text-yellow-500 mb-4" />
        <h1 className="text-2xl font-bold mb-3">Account Pending Approval</h1>
        <p className="text-gray-500">Your vendor account is being reviewed by our admin team. You'll be able to access the dashboard once approved.</p>
      </div>
    );
  }

  const navItems = [
    { path: '/vendor/dashboard', label: 'Overview', icon: LayoutDashboard },
    { path: '/vendor/products', label: 'Products', icon: Package },
    { path: '/vendor/orders', label: 'Orders', icon: ShoppingBag },
    { path: '/vendor/analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row gap-8">
        <aside className="md:w-64 shrink-0">
          <div className="card p-6 mb-6">
            <p className="font-semibold">{user?.storeName || user?.name}</p>
            <p className="text-xs text-gray-500">Vendor Account</p>
          </div>
          <nav className="card p-2">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  location.pathname === item.path ? 'bg-primary text-white' : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <item.icon size={18} />
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            ))}
            <button onClick={logout} className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">
              <LogOut size={18} /> <span className="text-sm font-medium">Logout</span>
            </button>
          </nav>
        </aside>
        <div className="flex-1">
          <Outlet />
        </div>
      </div>
    </div>
  );
}