const express = require('express');
const notificationsController = require('../controllers/notificationsController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/notifications - Get all notifications for current user
router.get('/', authenticate, notificationsController.getNotifications);

// GET /api/notifications/unread-count - Get unread notification count
router.get('/unread-count', authenticate, notificationsController.getUnreadCount);

// PUT /api/notifications/read-all - Mark all notifications as read
router.put('/read-all', authenticate, notificationsController.markAllAsRead);

// PUT /api/notifications/:id/read - Mark specific notification as read
router.put('/:id/read', authenticate, notificationsController.markAsRead);

module.exports = router;

