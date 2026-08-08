const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  getVendorOrders,
  getAllOrders,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect); // All order routes require auth

router.post('/', authorize('customer'), createOrder);
router.get('/my', authorize('customer'), getMyOrders);
router.get('/vendor', authorize('vendor'), getVendorOrders);
router.get('/', authorize('admin'), getAllOrders);
router.get('/:id', getOrderById);
router.put('/:id/status', authorize('vendor', 'admin'), updateOrderStatus);

module.exports = router;