const express = require('express');
const router = express.Router();
const { toggleWishlist, getWishlist, clearWishlist } = require('../controllers/wishlistController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('customer'));

router.get('/', getWishlist);
router.post('/:productId', toggleWishlist);
router.delete('/', clearWishlist);

module.exports = router;