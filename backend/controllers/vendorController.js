const Product = require('../models/Product');
const Order = require('../models/Order');
const Review = require('../models/Review');
const ApiResponse = require('../utils/apiResponse');

// @desc    Vendor dashboard stats
// @route   GET /api/vendor/dashboard
// @access  Private/Vendor
const getVendorDashboard = async (req, res, next) => {
  try {
    const vendorId = req.user._id;

    const [totalProducts, activeProducts, outOfStock] = await Promise.all([
      Product.countDocuments({ vendor: vendorId }),
      Product.countDocuments({ vendor: vendorId, isActive: true }),
      Product.countDocuments({ vendor: vendorId, stock: 0 }),
    ]);

    // Orders containing vendor's products
    const orders = await Order.find({ 'items.vendor': vendorId });

    let totalRevenue = 0;
    let totalOrders = orders.length;
    let pendingOrders = 0;

    orders.forEach((order) => {
      const vendorItems = order.items.filter(
        (item) => item.vendor && item.vendor.toString() === vendorId.toString()
      );
      vendorItems.forEach((item) => {
        totalRevenue += item.price * item.quantity;
      });
      if (order.status === 'Processing') pendingOrders++;
    });

    // Average rating across vendor products
    const products = await Product.find({ vendor: vendorId });
    const productIds = products.map((p) => p._id);
    const reviews = await Review.find({ product: { $in: productIds } });
    const avgRating =
      reviews.length > 0
        ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10
        : 0;

    // Monthly sales (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlySales = await Order.aggregate([
      { $match: { 'items.vendor': vendorId, createdAt: { $gte: sixMonthsAgo } } },
      { $unwind: '$items' },
      { $match: { 'items.vendor': vendorId } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          orders: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Top selling products
    const topProducts = await Order.aggregate([
      { $match: { 'items.vendor': vendorId } },
      { $unwind: '$items' },
      { $match: { 'items.vendor': vendorId } },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          totalSold: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        },
      },
      { $sort: { totalSold: -1 } },
      { $limit: 5 },
    ]);

    ApiResponse.success(res, {
      totalProducts,
      activeProducts,
      outOfStock,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalOrders,
      pendingOrders,
      avgRating,
      totalReviews: reviews.length,
      monthlySales,
      topProducts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get low stock products
// @route   GET /api/vendor/inventory
// @access  Private/Vendor
const getInventory = async (req, res, next) => {
  try {
    const { threshold = 5 } = req.query;

    const products = await Product.find({
      vendor: req.user._id,
      stock: { $lte: parseInt(threshold) },
    }).sort('stock');

    ApiResponse.success(res, products);
  } catch (error) {
    next(error);
  }
};

module.exports = { getVendorDashboard, getInventory };