import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingCart, Eye } from 'lucide-react';
import { StarRating } from '@/components/common/StarRating';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { wishlistAPI } from '@/services/api';
import toast from 'react-hot-toast';
import { useState } from 'react';

export function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [isWishlisted, setIsWishlisted] = useState(false);

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return toast.error('Please login to add to wishlist');
    try {
      const res = await wishlistAPI.toggle(product._id);
      setIsWishlisted(res.data.inWishlist);
      toast.success(res.data.inWishlist ? 'Added to wishlist' : 'Removed from wishlist');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const discount = product.comparePrice
    ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      className="card group overflow-hidden"
    >
      {/* Image */}
      <Link to={`/product/${product.slug}`} className="relative block aspect-square overflow-hidden bg-gray-100">
        <img
          src={product.images?.[0] || '/placeholder-product.jpg'}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          loading="lazy"
        />
        {discount > 0 && (
          <span className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
            -{discount}%
          </span>
        )}
        {product.isFlashSale && (
          <span className="absolute top-3 right-3 bg-accent text-white text-xs font-bold px-2 py-1 rounded-full animate-pulse">
            ⚡ Flash Sale
          </span>
        )}
        
        {/* Hover Actions */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100">
          <button
            onClick={(e) => { e.preventDefault(); addToCart(product); }}
            className="p-3 bg-white rounded-full shadow-lg hover:bg-primary hover:text-white transition-all"
          >
            <ShoppingCart size={18} />
          </button>
          <Link
            to={`/product/${product.slug}`}
            className="p-3 bg-white rounded-full shadow-lg hover:bg-primary hover:text-white transition-all"
          >
            <Eye size={18} />
          </Link>
        </div>
      </Link>

      {/* Content */}
      <div className="p-4">
        <p className="text-xs text-gray-500 mb-1">{product.category?.name}</p>
        <Link to={`/product/${product.slug}`}>
          <h3 className="font-semibold text-gray-900 dark:text-white line-clamp-2 mb-2 group-hover:text-primary transition-colors">
            {product.name}
          </h3>
        </Link>
        
        <div className="flex items-center gap-2 mb-3">
          <StarRating rating={product.ratings} size={14} />
          <span className="text-xs text-gray-500">({product.numReviews})</span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-primary">${product.price.toFixed(2)}</span>
            {product.comparePrice > 0 && (
              <span className="text-sm text-gray-400 line-through">${product.comparePrice.toFixed(2)}</span>
            )}
          </div>
          <button
            onClick={handleWishlist}
            className={`p-2 rounded-full transition-all ${
              isWishlisted ? 'text-red-500 bg-red-50' : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
            }`}
          >
            <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}