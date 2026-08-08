const User = require('../models/User');
const Product = require('../models/Product');
const ApiResponse = require('../utils/apiResponse');

// @desc    Toggle wishlist item
// @route   POST /api/wishlist/:productId
// @access  Private/Customer
const toggleWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const productId = req.params.productId;

    const product = await Product.findById(productId);
    if (!product) {
      return ApiResponse.error(res, 'Product not found', 404);
    }

    const index = user.wishlist.indexOf(productId);
    if (index > -1) {
      user.wishlist.splice(index, 1);
      await user.save();
      return ApiResponse.success(res, { inWishlist: false }, 'Removed from wishlist');
    } else {
      user.wishlist.push(productId);
      await user.save();
      return ApiResponse.success(res, { inWishlist: true }, 'Added to wishlist');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get wishlist
// @route   GET /api/wishlist
// @access  Private/Customer
const getWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'wishlist',
      populate: { path: 'category', select: 'name slug' },
    });

    ApiResponse.success(res, user.wishlist);
  } catch (error) {
    next(error);
  }
};

// @desc    Clear wishlist
// @route   DELETE /api/wishlist
// @access  Private/Customer
const clearWishlist = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { wishlist: [] });
    ApiResponse.success(res, null, 'Wishlist cleared');
  } catch (error) {
    next(error);
  }
};

module.exports = { toggleWishlist, getWishlist, clearWishlist };