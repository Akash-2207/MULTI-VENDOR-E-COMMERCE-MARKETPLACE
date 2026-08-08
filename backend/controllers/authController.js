const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const ApiResponse = require('../utils/apiResponse');

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return ApiResponse.error(res, 'Email already registered', 400);
    }

    // Only allow customer and vendor self-registration
    if (role === 'admin') {
      return ApiResponse.error(res, 'Cannot register as admin', 403);
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role === 'vendor' ? 'vendor' : 'customer',
      isApproved: role === 'vendor' ? false : true,
    });

    const token = generateToken(user._id, user.role);

    ApiResponse.success(res, {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isApproved: user.isApproved,
      token,
    }, 'Registration successful', 201);
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return ApiResponse.error(res, 'Please provide email and password', 400);
    }

    const user = await User.findOne({ email });

    if (!user || !(await user.matchPassword(password))) {
      return ApiResponse.error(res, 'Invalid email or password', 401);
    }

    const token = generateToken(user._id, user.role);

    ApiResponse.success(res, {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      storeName: user.storeName,
      isApproved: user.isApproved,
      token,
    }, 'Login successful');
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) return ApiResponse.error(res, 'User not found', 404);
    ApiResponse.success(res, user);
  } catch (error) {
    next(error);
  }
};

// @desc    Update profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return ApiResponse.error(res, 'User not found', 404);

    const allowedFields = ['name', 'phone', 'address', 'avatar', 'storeName', 'storeDescription'];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) user[field] = req.body[field];
    });

    if (req.body.password) {
      user.password = req.body.password; // Will be hashed by pre-save hook
    }

    const updatedUser = await user.save();
    const token = generateToken(updatedUser._id, updatedUser.role);

    ApiResponse.success(res, {
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      avatar: updatedUser.avatar,
      phone: updatedUser.phone,
      address: updatedUser.address,
      storeName: updatedUser.storeName,
      token,
    }, 'Profile updated successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getProfile, updateProfile };