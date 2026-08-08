const express = require('express');
const router = express.Router();
const { getVendorDashboard, getInventory } = require('../controllers/vendorController');
const { protect, authorize, vendorApproved } = require('../middleware/authMiddleware');

router.use(protect, authorize('vendor'), vendorApproved);

router.get('/dashboard', getVendorDashboard);
router.get('/inventory', getInventory);

module.exports = router;