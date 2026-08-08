const Order = require('../models/Order');
const Product = require('../models/Product');
const ApiResponse = require('../utils/apiResponse');

// @desc    Create order (Checkout)
// @route   POST /api/orders
// @access  Private/Customer
const createOrder = async (req, res, next) => {
  try {
    const { items, shippingAddress, paymentMethod } = req.body;

    if (!items || items.length === 0) {
      return ApiResponse.error(res, 'No items in order', 400);
    }

    if (!shippingAddress || !shippingAddress.street || !shippingAddress.city) {
      return ApiResponse.error(res, 'Complete shipping address is required', 400);
    }

    // Validate products and calculate prices
    let itemsPrice = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return ApiResponse.error(res, `Product ${item.product} not found`, 404);
      }
      if (!product.isActive) {
        return ApiResponse.error(res, `Product "${product.name}" is no longer available`, 400);
      }
      if (product.stock < item.quantity) {
        return ApiResponse.error(
          res,
          `Insufficient stock for "${product.name}". Only ${product.stock} available`,
          400
        );
      }

      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        image: product.images[0],
        vendor: product.vendor,
      });

      itemsPrice += product.price * item.quantity;

      // Reduce stock
      product.stock -= item.quantity;
      await product.save();
    }

    const shippingPrice = itemsPrice > 500 ? 0 : 50; // Free shipping over 500
    const taxPrice = Math.round(itemsPrice * 0.08 * 100) / 100; // 8% tax
    const totalPrice = itemsPrice + shippingPrice + taxPrice;

    const order = await Order.create({
      customer: req.user._id,
      items: orderItems,
      shippingAddress,
      paymentMethod: paymentMethod || 'COD',
      paymentStatus: paymentMethod === 'COD' ? 'Pending' : 'Paid',
      itemsPrice,
      shippingPrice,
      taxPrice,
      totalPrice,
      status: 'Processing',
    });

    const populatedOrder = await Order.findById(order._id)
      .populate('customer', 'name email')
      .populate('items.product', 'name slug');

    ApiResponse.success(res, populatedOrder, 'Order placed successfully', 201);
  } catch (error) {
    next(error);
  }
};

// @desc    Get my orders (Customer)
// @route   GET /api/orders/my
// @access  Private/Customer
const getMyOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const filter = { customer: req.user._id };
    if (status) filter.status = status;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('items.product', 'name slug')
        .sort('-createdAt')
        .skip(skip)
        .limit(limitNum),
      Order.countDocuments(filter),
    ]);

    ApiResponse.success(res, {
      orders,
      pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate('items.product', 'name slug')
      .populate('items.vendor', 'name storeName');

    if (!order) {
      return ApiResponse.error(res, 'Order not found', 404);
    }

    // Customer can only view own orders
    if (
      req.user.role === 'customer' &&
      order.customer._id.toString() !== req.user._id.toString()
    ) {
      return ApiResponse.error(res, 'Not authorized to view this order', 403);
    }

    // Vendor can only view orders containing their products
    if (req.user.role === 'vendor') {
      const hasVendorItems = order.items.some(
        (item) => item.vendor && item.vendor.toString() === req.user._id.toString()
      );
      if (!hasVendorItems && req.user.role !== 'admin') {
        return ApiResponse.error(res, 'Not authorized to view this order', 403);
      }
    }

    ApiResponse.success(res, order);
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Vendor or Admin
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];

    if (!validStatuses.includes(status)) {
      return ApiResponse.error(res, `Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400);
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return ApiResponse.error(res, 'Order not found', 404);
    }

    // Vendor can only update orders containing their products
    if (req.user.role === 'vendor') {
      const hasVendorItems = order.items.some(
        (item) => item.vendor && item.vendor.toString() === req.user._id.toString()
      );
      if (!hasVendorItems) {
        return ApiResponse.error(res, 'Not authorized to update this order', 403);
      }
    }

    order.status = status;
    if (status === 'Delivered') {
      order.deliveredAt = new Date();
      order.paymentStatus = 'Paid';
    }
    if (status === 'Cancelled') {
      // Restore stock
      for (const item of order.items) {
        const product = await Product.findById(item.product);
        if (product) {
          product.stock += item.quantity;
          await product.save();
        }
      }
    }

    const updated = await order.save();
    ApiResponse.success(res, updated, `Order status updated to ${status}`);
  } catch (error) {
    next(error);
  }
};

// @desc    Get vendor orders
// @route   GET /api/orders/vendor
// @access  Private/Vendor
const getVendorOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const filter = { 'items.vendor': req.user._id };
    if (status) filter.status = status;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('customer', 'name email')
        .populate('items.product', 'name slug')
        .sort('-createdAt')
        .skip(skip)
        .limit(limitNum),
      Order.countDocuments(filter),
    ]);

    // Filter items to only show vendor's items
    const filteredOrders = orders.map((order) => {
      const vendorItems = order.items.filter(
        (item) => item.vendor && item.vendor.toString() === req.user._id.toString()
      );
      return { ...order.toObject(), items: vendorItems };
    });

    ApiResponse.success(res, {
      orders: filteredOrders,
      pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders (Admin)
// @route   GET /api/orders
// @access  Private/Admin
const getAllOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('customer', 'name email')
        .sort('-createdAt')
        .skip(skip)
        .limit(limitNum),
      Order.countDocuments(filter),
    ]);

    ApiResponse.success(res, {
      orders,
      pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  getVendorOrders,
  getAllOrders,
};