const Product = require('../models/Product');
const Category = require('../models/Category');
const Review = require('../models/Review');
const ApiResponse = require('../utils/apiResponse');

// Helper: generate slug
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

// @desc    Create product
// @route   POST /api/products
// @access  Private/Vendor
const createProduct = async (req, res, next) => {
  try {
    const { name, description, price, comparePrice, category, stock, sku, tags, isFeatured, isFlashSale } = req.body;

    if (!name || !description || !price || !category) {
      return ApiResponse.error(res, 'Name, description, price, and category are required', 400);
    }

    // Verify category exists
    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      return ApiResponse.error(res, 'Category not found', 404);
    }

    let slug = generateSlug(name);
    const existingSlug = await Product.findOne({ slug });
    if (existingSlug) {
      slug = `${slug}-${Date.now()}`;
    }

    // Handle multiple image uploads
    let images = [];
    if (req.files && req.files.length > 0) {
      images = req.files.map((file) => `/uploads/${file.filename}`);
    } else if (req.body.images) {
      images = typeof req.body.images === 'string' ? [req.body.images] : req.body.images;
    }

    if (images.length === 0) {
      return ApiResponse.error(res, 'At least one product image is required', 400);
    }

    const product = await Product.create({
      name,
      slug,
      description,
      price: parseFloat(price),
      comparePrice: comparePrice ? parseFloat(comparePrice) : 0,
      images,
      category,
      vendor: req.user._id,
      stock: stock ? parseInt(stock) : 0,
      sku: sku || `SKU-${Date.now()}`,
      tags: tags ? (typeof tags === 'string' ? tags.split(',').map((t) => t.trim()) : tags) : [],
      isFeatured: isFeatured === 'true' || isFeatured === true,
      isFlashSale: isFlashSale === 'true' || isFlashSale === true,
    });

    const populatedProduct = await Product.findById(product._id)
      .populate('category', 'name slug')
      .populate('vendor', 'name storeName');

    ApiResponse.success(res, populatedProduct, 'Product created successfully', 201);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all products with filters, search, sort, pagination
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 12,
      sort = '-createdAt',
      category,
      vendor,
      minPrice,
      maxPrice,
      search,
      isFeatured,
      isFlashSale,
      rating,
    } = req.query;

    const filter = { isActive: true };

    if (category) filter.category = category;
    if (vendor) filter.vendor = vendor;
    if (isFeatured === 'true') filter.isFeatured = true;
    if (isFlashSale === 'true') filter.isFlashSale = true;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseFloat(minPrice);
      if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
    }
    if (rating) {
      filter.ratings = { $gte: parseFloat(rating) };
    }

    // Text search
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .populate('vendor', 'name storeName')
        .sort(sort)
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    ApiResponse.success(res, {
      products,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product by slug
// @route   GET /api/products/:slug
// @access  Public
const getProductBySlug = async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug })
      .populate('category', 'name slug')
      .populate('vendor', 'name storeName avatar');

    if (!product) {
      return ApiResponse.error(res, 'Product not found', 404);
    }

    // Get reviews for this product
    const reviews = await Review.find({ product: product._id })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 });

    // Get related products (same category)
    const relatedProducts = await Product.find({
      category: product.category._id,
      _id: { $ne: product._id },
      isActive: true,
    })
      .limit(4)
      .populate('category', 'name slug');

    ApiResponse.success(res, { product, reviews, relatedProducts });
  } catch (error) {
    next(error);
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private/Vendor (own) or Admin
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return ApiResponse.error(res, 'Product not found', 404);
    }

    // Vendor can only update own products
    if (req.user.role === 'vendor' && product.vendor.toString() !== req.user._id.toString()) {
      return ApiResponse.error(res, 'Not authorized to update this product', 403);
    }

    const allowedFields = [
      'name', 'description', 'price', 'comparePrice', 'category',
      'stock', 'sku', 'tags', 'isFeatured', 'isFlashSale', 'isActive',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (field === 'price' || field === 'comparePrice') {
          product[field] = parseFloat(req.body[field]);
        } else if (field === 'stock') {
          product[field] = parseInt(req.body[field]);
        } else if (field === 'tags') {
          product[field] = typeof req.body.tags === 'string'
            ? req.body.tags.split(',').map((t) => t.trim())
            : req.body.tags;
        } else {
          product[field] = req.body[field];
        }
      }
    });

    if (req.body.name) {
      product.slug = generateSlug(req.body.name);
    }

    // Handle new image uploads
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map((file) => `/uploads/${file.filename}`);
      product.images = [...product.images, ...newImages];
    }

    const updated = await product.save();
    const populated = await Product.findById(updated._id)
      .populate('category', 'name slug')
      .populate('vendor', 'name storeName');

    ApiResponse.success(res, populated, 'Product updated successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private/Vendor (own) or Admin
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return ApiResponse.error(res, 'Product not found', 404);
    }

    if (req.user.role === 'vendor' && product.vendor.toString() !== req.user._id.toString()) {
      return ApiResponse.error(res, 'Not authorized to delete this product', 403);
    }

    await product.deleteOne();
    await Review.deleteMany({ product: product._id });

    ApiResponse.success(res, null, 'Product deleted successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Remove product image
// @route   DELETE /api/products/:id/images/:imageIndex
// @access  Private/Vendor (own) or Admin
const removeProductImage = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return ApiResponse.error(res, 'Product not found', 404);
    }

    if (req.user.role === 'vendor' && product.vendor.toString() !== req.user._id.toString()) {
      return ApiResponse.error(res, 'Not authorized', 403);
    }

    const imageIndex = parseInt(req.params.imageIndex);
    if (imageIndex >= 0 && imageIndex < product.images.length) {
      product.images.splice(imageIndex, 1);
      await product.save();
    }

    ApiResponse.success(res, product.images, 'Image removed successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Get vendor's own products
// @route   GET /api/products/vendor/my
// @access  Private/Vendor
const getMyProducts = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const filter = { vendor: req.user._id };

    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .sort('-createdAt')
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    ApiResponse.success(res, {
      products,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get featured products
// @route   GET /api/products/featured
// @access  Public
const getFeaturedProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isFeatured: true, isActive: true })
      .populate('category', 'name slug')
      .populate('vendor', 'storeName')
      .limit(8)
      .sort('-createdAt');

    ApiResponse.success(res, products);
  } catch (error) {
    next(error);
  }
};

// @desc    Get flash sale products
// @route   GET /api/products/flash-sale
// @access  Public
const getFlashSaleProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isFlashSale: true, isActive: true })
      .populate('category', 'name slug')
      .limit(8)
      .sort('-createdAt');

    ApiResponse.success(res, products);
  } catch (error) {
    next(error);
  }
};

// @desc    Get trending products (most reviewed)
// @route   GET /api/products/trending
// @access  Public
const getTrendingProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isActive: true })
      .populate('category', 'name slug')
      .sort('-numReviews')
      .limit(8);

    ApiResponse.success(res, products);
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};