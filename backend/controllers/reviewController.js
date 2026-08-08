const Review = require('../models/Review');
const Product = require('../models/Product');
const Order = require('../models/Order');
const ApiResponse = require('../utils/apiResponse');

// @desc    Create review
// @route   POST /api/reviews/:productId
// @access  Private/Customer
const createReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;

    if (!rating || !comment) {
      return ApiResponse.error(res, 'Rating and comment are required', 400);
    }

    if (rating < 1 || rating > 5) {
      return ApiResponse.error(res, 'Rating must be between 1 and 5', 400);
    }

    const product = await Product.findById(req.params.productId);
    if (!product) {
      return ApiResponse.error(res, 'Product not found', 404);
    }

    // Check if already reviewed
    const existingReview = await Review.findOne({
      product: product._id,
      user: req.user._id,
    });
    if (existingReview) {
      return ApiResponse.error(res, 'You have already reviewed this product', 400);
    }

    // Check if user purchased this product (verified purchase)
    const hasPurchased = await Order.findOne({
      customer: req.user._id,
      'items.product': product._id,
      status: 'Delivered',
    });

    const review = await Review.create({
      product: product._id,
      user: req.user._id,
      rating: parseInt(rating),
      comment,
      isVerifiedPurchase: !!hasPurchased,
    });

    // Update product rating
    const allReviews = await Review.find({ product: product._id });
    const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

    product.ratings = Math.round(avgRating * 10) / 10;
    product.numReviews = allReviews.length;
    await product.save();

    const populatedReview = await Review.findById(review._id).populate('user', 'name avatar');

    ApiResponse.success(res, populatedReview, 'Review submitted successfully', 201);
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviews for a product
// @route   GET /api/reviews/product/:productId
// @access  Public
const getProductReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ product: req.params.productId })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 });

    ApiResponse.success(res, reviews);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete own review
// @route   DELETE /api/reviews/:id
// @access  Private/Customer
const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return ApiResponse.error(res, 'Review not found', 404);
    }

    if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return ApiResponse.error(res, 'Not authorized to delete this review', 403);
    }

    const productId = review.product;
    await review.deleteOne();

    // Recalculate product rating
    const allReviews = await Review.find({ product: productId });
    const product = await Product.findById(productId);
    if (product) {
      if (allReviews.length > 0) {
        const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
        product.ratings = Math.round(avgRating * 10) / 10;
      } else {
        product.ratings = 0;
      }
      product.numReviews = allReviews.length;
      await product.save();
    }

    ApiResponse.success(res, null, 'Review deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { createReview, getProductReviews, deleteReview };