const express = require('express');
const router = express.Router();
const {
  createProduct,
  getProducts,
  getProductBySlug,
  updateProduct,
  deleteProduct,
  removeProductImage,
  getMyProducts,
  getFeaturedProducts,
  getFlashSaleProducts,
  getTrendingProducts,
} = require('../controllers/productController');
const { protect, authorize, vendorApproved } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Public routes
router.get('/', getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/flash-sale', getFlashSaleProducts);
router.get('/trending', getTrendingProducts);

// Vendor products (must come before /:slug)
router.get('/vendor/my', protect, authorize('vendor'), getMyProducts);

// Single product
router.get('/:slug', getProductBySlug);

// Vendor/Admin routes
router.post(
  '/',
  protect,
  authorize('vendor', 'admin'),
  vendorApproved,
  upload.array('images', 5),
  createProduct
);

router
  .route('/:id')
  .put(protect, authorize('vendor', 'admin'), upload.array('images', 5), updateProduct)
  .delete(protect, authorize('vendor', 'admin'), deleteProduct);

router.delete('/:id/images/:imageIndex', protect, authorize('vendor', 'admin'), removeProductImage);

module.exports = router;