const express = require('express');
const router = express.Router();
const {
  getAdminDashboard,
  getAllUsers,
  approveVendor,
  getPendingVendors,
  toggleProductStatus,
  deleteUser,
  getSalesReport,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAllUsers);
router.delete('/users/:id', deleteUser);
router.get('/vendors/pending', getPendingVendors);
router.put('/vendors/:id/approve', approveVendor);
router.put('/products/:id/toggle', toggleProductStatus);
router.get('/reports/sales', getSalesReport);

module.exports = router;