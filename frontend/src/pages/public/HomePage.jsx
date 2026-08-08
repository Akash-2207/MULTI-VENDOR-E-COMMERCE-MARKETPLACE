import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Truck, Shield, Headphones, CreditCard, Zap, TrendingUp, Award } from 'lucide-react';
import { ProductCard } from '@/components/products/ProductCard';
import { Button } from '@/components/common/Button';
import { productAPI, categoryAPI } from '@/services/api';

export function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [flashSale, setFlashSale] = useState([]);
  const [trending, setTrending] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [feat, flash, trend, cats] = await Promise.all([
          productAPI.getFeatured(),
          productAPI.getFlashSale(),
          productAPI.getTrending(),
          categoryAPI.getAll({ isActive: true }),
        ]);
        setFeatured(feat.data || []);
        setFlashSale(flash.data || []);
        setTrending(trend.data || []);
        setCategories((cats.data || []).slice(0, 8));
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700" />
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 25% 25%, white 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-32">
          <div className="max-w-2xl">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="inline-block px-4 py-1.5 bg-white/20 backdrop-blur-sm rounded-full text-white text-sm font-medium mb-6">
                🎉 Grand Opening — Up to 50% Off
              </span>
              <h1 className="text-4xl md:text-6xl font-bold text-white leading-tight mb-6">
                Discover Amazing Products from <span className="text-yellow-300">Top Vendors</span>
              </h1>
              <p className="text-lg text-blue-100 mb-8 max-w-lg">
                Shop thousands of products from verified sellers. Fast shipping, secure payments, and premium quality guaranteed.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link to="/shop">
                  <Button className="bg-white text-primary hover:bg-gray-100 px-8 py-3 text-lg">
                    Shop Now <ArrowRight size={20} />
                  </Button>
                </Link>
                <Link to="/register?role=vendor">
                  <Button variant="outline" className="border-white text-white hover:bg-white hover:text-primary px-8 py-3 text-lg">
                    Sell on MarketHub
                  </Button>
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: Truck, title: 'Free Shipping', desc: 'On orders over $500' },
            { icon: Shield, title: 'Secure Payment', desc: '100% protected' },
            { icon: Headphones, title: '24/7 Support', desc: 'Dedicated help team' },
            { icon: CreditCard, title: 'Easy Returns', desc: '30-day return policy' },
          ].map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1 }}
              className="card p-5 flex items-center gap-4"
            >
              <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 rounded-xl flex items-center justify-center text-primary shrink-0">
                <feature.icon size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-sm">{feature.title}</h3>
                <p className="text-xs text-gray-500">{feature.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold">Shop by Category</h2>
          <Link to="/categories" className="text-primary font-medium hover:underline flex items-center gap-1">
            View All <ArrowRight size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
          {categories.map((cat, i) => (
            <motion.div
              key={cat._id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link to={`/shop?category=${cat._id}`} className="card p-4 text-center group">
                <div className="w-16 h-16 mx-auto mb-3 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                  {cat.image ? (
                    <img src={cat.image} alt={cat.name} className="w-10 h-10 object-contain" />
                  ) : (
                    <span className="text-2xl">📦</span>
                  )}
                </div>
                <p className="text-sm font-medium group-hover:text-primary transition-colors">{cat.name}</p>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Flash Sale */}
      {flashSale.length > 0 && (
        <section className="bg-gradient-to-r from-red-500 to-orange-500 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-8">
              <Zap className="text-yellow-300 animate-pulse" size={32} />
              <h2 className="text-2xl md:text-3xl font-bold text-white">Flash Sale</h2>
              <span className="bg-white/20 backdrop-blur-sm text-white px-3 py-1 rounded-full text-sm font-medium">
                Limited Time Only
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {flashSale.slice(0, 4).map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Award className="text-accent" size={28} />
            <h2 className="text-2xl font-bold">Featured Products</h2>
          </div>
          <Link to="/shop" className="text-primary font-medium hover:underline flex items-center gap-1">
            View All <ArrowRight size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.slice(0, 8).map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      </section>

      {/* Trending Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-secondary" size={28} />
            <h2 className="text-2xl font-bold">Trending Now</h2>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {trending.slice(0, 4).map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-primary to-secondary rounded-2xl p-8 md:p-12 text-center text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
          <div className="relative z-10 max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Become a Seller Today</h2>
            <p className="text-blue-100 mb-8 text-lg">Join thousands of vendors and reach millions of customers. Zero setup fees, powerful dashboard, and dedicated support.</p>
            <Link to="/register?role=vendor">
              <Button className="bg-white text-primary hover:bg-gray-100 px-8 py-3 text-lg">
                Start Selling Free
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}