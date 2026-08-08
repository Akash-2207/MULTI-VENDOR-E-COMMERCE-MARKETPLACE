import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingCart, Truck, Shield, RotateCcw, Minus, Plus, Check } from 'lucide-react';
import { StarRating } from '@/components/common/StarRating';
import { ProductCard } from '@/components/products/ProductCard';
import { Button } from '@/components/common/Button';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { productAPI, reviewAPI, wishlistAPI } from '@/services/api';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

export function ProductDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await productAPI.getBySlug(slug);
        setData(res.data);
        setSelectedImage(0);
        setQuantity(1);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [slug]);

  const handleAddToCart = () => {
    if (!data) return;
    addToCart(data.product, quantity);
  };

  const handleBuyNow = () => {
    if (!user) return navigate('/login');
    addToCart(data.product, quantity);
    navigate('/checkout');
  };

  const handleWishlist = async () => {
    if (!user) return toast.error('Please login first');
    try {
      const res = await wishlistAPI.toggle(data.product._id);
      setIsWishlisted(res.data.inWishlist);
      toast.success(res.data.inWishlist ? 'Added to wishlist' : 'Removed from wishlist');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const onSubmitReview = async (formData) => {
    if (!user) return toast.error('Please login to review');
    try {
      await reviewAPI.create(data.product._id, formData);
      toast.success('Review submitted!');
      reset();
      // Refresh product data
      const res = await productAPI.getBySlug(slug);
      setData(res.data);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  const { product, reviews, relatedProducts } = data;
  const discount = product.comparePrice
    ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav className="text-sm text-gray-500 mb-6">
        <Link to="/" className="hover:text-primary">Home</Link> /{' '}
        <Link to="/shop" className="hover:text-primary">Shop</Link> /{' '}
        <Link to={`/shop?category=${product.category?._id}`} className="hover:text-primary">{product.category?.name}</Link> /{' '}
        <span className="text-gray-900 dark:text-white">{product.name}</span>
      </nav>

      {/* Product Main */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-16">
        {/* Images */}
        <div>
          <motion.div
            key={selectedImage}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="aspect-square rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-800 mb-4"
          >
            <img
              src={product.images?.[selectedImage]}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </motion.div>
          {product.images?.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`w-20 h-20 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                    selectedImage === i ? 'border-primary' : 'border-transparent hover:border-gray-300'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <div className="flex items-center gap-3 mb-3">
            {product.isFlashSale && (
              <span className="bg-accent text-white text-xs font-bold px-3 py-1 rounded-full">⚡ Flash Sale</span>
            )}
            {product.isFeatured && (
              <span className="bg-secondary text-white text-xs font-bold px-3 py-1 rounded-full">Featured</span>
            )}
          </div>

          <h1 className="text-3xl font-bold mb-3">{product.name}</h1>

          <div className="flex items-center gap-3 mb-4">
            <StarRating rating={product.ratings} size={20} />
            <span className="text-gray-500">({product.numReviews} reviews)</span>
          </div>

          <div className="flex items-baseline gap-3 mb-6">
            <span className="text-4xl font-bold text-primary">${product.price.toFixed(2)}</span>
            {product.comparePrice > 0 && (
              <>
                <span className="text-xl text-gray-400 line-through">${product.comparePrice.toFixed(2)}</span>
                <span className="text-green-600 font-semibold">Save {discount}%</span>
              </>
            )}
          </div>

          <p className="text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">{product.description}</p>

          {/* Stock */}
          <div className="mb-6">
            {product.stock > 0 ? (
              <p className="text-green-600 font-medium flex items-center gap-2">
                <Check size={18} /> In Stock ({product.stock} available)
              </p>
            ) : (
              <p className="text-red-500 font-medium">Out of Stock</p>
            )}
          </div>

          {/* Quantity */}
          <div className="flex items-center gap-4 mb-6">
            <span className="font-medium">Quantity:</span>
            <div className="flex items-center border rounded-lg">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Minus size={16} />
              </button>
              <span className="px-4 font-medium min-w-[50px] text-center">{quantity}</span>
              <button
                onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 mb-8">
            <Button onClick={handleAddToCart} disabled={product.stock === 0} className="flex-1">
              <ShoppingCart size={20} /> Add to Cart
            </Button>
            <Button onClick={handleBuyNow} variant="secondary" disabled={product.stock === 0} className="flex-1">
              Buy Now
            </Button>
            <button
              onClick={handleWishlist}
              className={`p-3 rounded-lg border-2 transition-all ${
                isWishlisted ? 'border-red-500 text-red-500 bg-red-50' : 'border-gray-300 hover:border-red-500 hover:text-red-500'
              }`}
            >
              <Heart size={20} fill={isWishlisted ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Trust Badges */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { icon: Truck, text: 'Free Shipping' },
              { icon: Shield, text: 'Secure Payment' },
              { icon: RotateCcw, text: 'Easy Returns' },
            ].map((badge, i) => (
              <div key={i} className="flex flex-col items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <badge.icon size={20} className="text-primary" />
                <span className="text-xs text-center">{badge.text}</span>
              </div>
            ))}
          </div>

          {/* Vendor Info */}
          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <p className="text-sm text-gray-500">Sold by</p>
            <p className="font-semibold text-primary">{product.vendor?.storeName || product.vendor?.name}</p>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="mb-16">
        <h2 className="text-2xl font-bold mb-6">Customer Reviews ({reviews?.length || 0})</h2>

        {/* Review Form */}
        {user?.role === 'customer' && (
          <div className="card p-6 mb-8">
            <h3 className="font-semibold mb-4">Write a Review</h3>
            <form onSubmit={handleSubmit(onSubmitReview)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Rating</label>
                <select {...register('rating', { required: 'Rating is required' })} className="input-field">
                  <option value="">Select rating</option>
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>{'★'.repeat(r)} ({r})</option>
                  ))}
                </select>
                {errors.rating && <p className="text-red-500 text-sm mt-1">{errors.rating.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Comment</label>
                <textarea
                  {...register('comment', { required: 'Comment is required', minLength: 10 })}
                  rows={3}
                  className="input-field"
                  placeholder="Share your experience with this product..."
                />
                {errors.comment && <p className="text-red-500 text-sm mt-1">{errors.comment.message}</p>}
              </div>
              <Button type="submit">Submit Review</Button>
            </form>
          </div>
        )}

        {/* Reviews List */}
        <div className="space-y-4">
          {reviews?.length === 0 && <p className="text-gray-500">No reviews yet. Be the first to review!</p>}
          {reviews?.map((review) => (
            <div key={review._id} className="card p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-bold">
                    {review.user?.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium">{review.user?.name}</p>
                    {review.isVerifiedPurchase && (
                      <p className="text-xs text-green-600 flex items-center gap-1">
                        <Check size={12} /> Verified Purchase
                      </p>
                    )}
                  </div>
                </div>
                <StarRating rating={review.rating} size={14} />
              </div>
              <p className="text-gray-600 dark:text-gray-300">{review.comment}</p>
              <p className="text-xs text-gray-400 mt-2">
                {new Date(review.createdAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts?.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold mb-6">Related Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}