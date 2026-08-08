const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiResponse = require('../utils/apiResponse');

// @desc    Create category
// @route   POST /api/categories
// @access  Private/Admin
const createCategory = async (req, res, next) => {
  try {
    const { name, description, parentCategory } = req.body;

    if (!name) {
      return ApiResponse.error(res, 'Category name is required', 400);
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const existing = await Category.findOne({ slug });
    if (existing) {
      return ApiResponse.error(res, 'Category with this name already exists', 400);
    }

    const category = await Category.create({
      name,
      slug,
      description: description || '',
      parentCategory: parentCategory || null,
      image: req.file ? `/uploads/${req.file.filename}` : '',
    });

    ApiResponse.success(res, category, 'Category created successfully', 201);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all categories
// @route   GET /api/categories
// @access  Public
const getCategories = async (req, res, next) => {
  try {
    const { isActive, parent } = req.query;
    const filter = {};

    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (parent) filter.parentCategory = parent;
    if (!parent && parent !== undefined) filter.parentCategory = null;

    const categories = await Category.find(filter)
      .populate('parentCategory', 'name slug')
      .sort({ createdAt: -1 });

    // Count products per category
    const categoriesWithCount = await Promise.all(
      categories.map(async (cat) => {
        const productCount = await Product.countDocuments({
          category: cat._id,
          isActive: true,
        });
        return { ...cat.toObject(), productCount };
      })
    );

    ApiResponse.success(res, categoriesWithCount);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single category by slug
// @route   GET /api/categories/:slug
// @access  Public
const getCategoryBySlug = async (req, res, next) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug }).populate(
      'parentCategory',
      'name slug'
    );

    if (!category) {
      return ApiResponse.error(res, 'Category not found', 404);
    }

    ApiResponse.success(res, category);
  } catch (error) {
    next(error);
  }
};

// @desc    Update category
// @route   PUT /api/categories/:id
// @access  Private/Admin
const updateCategory = async (req, res, next) => {
  try {
    const { name, description, isActive, parentCategory } = req.body;

    const category = await Category.findById(req.params.id);
    if (!category) {
      return ApiResponse.error(res, 'Category not found', 404);
    }

    if (name) {
      category.name = name;
      category.slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }
    if (description !== undefined) category.description = description;
    if (isActive !== undefined) category.isActive = isActive;
    if (parentCategory !== undefined) category.parentCategory = parentCategory;
    if (req.file) category.image = `/uploads/${req.file.filename}`;

    const updated = await category.save();
    ApiResponse.success(res, updated, 'Category updated successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Delete category
// @route   DELETE /api/categories/:id
// @access  Private/Admin
const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return ApiResponse.error(res, 'Category not found', 404);
    }

    // Check if products exist in this category
    const productCount = await Product.countDocuments({ category: category._id });
    if (productCount > 0) {
      return ApiResponse.error(
        res,
        `Cannot delete. ${productCount} products are assigned to this category`,
        400
      );
    }

    await category.deleteOne();
    ApiResponse.success(res, null, 'Category deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCategory,
  getCategories,
  getCategoryBySlug,
  updateCategory,
  deleteCategory,
};