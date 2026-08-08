const express = require('express');
const router = express.Router();
const { createReview, getProductReviews, deleteReview } = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/product/:productId', getProductReviews);
router.post('/:productId', protect, authorize('customer'), createReview);
router.delete('/:id', protect, deleteReview);

module.exports = router;