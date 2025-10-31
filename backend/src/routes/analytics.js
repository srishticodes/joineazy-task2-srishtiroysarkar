const express = require('express');
const analyticsController = require('../controllers/analyticsController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/analytics - Get analytics dashboard data (Admin only)
router.get('/', authenticate, requireAdmin, analyticsController.getAnalytics);

module.exports = router;

