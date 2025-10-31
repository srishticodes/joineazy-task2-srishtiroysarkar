const express = require('express');
const { body } = require('express-validator');
const groupController = require('../controllers/groupController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   POST /api/groups
 * @desc    Create a new group (Students only)
 * @access  Private (Student)
 */
router.post(
  '/',
  authenticate,
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Group name is required')
      .isLength({ max: 255 })
      .withMessage('Group name must not exceed 255 characters'),
    
    body('members')
      .optional()
      .isArray()
      .withMessage('Members must be an array'),
  ],
  groupController.createGroup
);

/**
 * @route   GET /api/groups
 * @desc    Get all groups for current user
 * @access  Private
 */
router.get('/', authenticate, groupController.getGroups);

/**
 * @route   GET /api/groups/:id
 * @desc    Get group by ID with members and assignments
 * @access  Private
 */
router.get('/:id', authenticate, groupController.getGroupById);

/**
 * @route   POST /api/groups/:id/invite
 * @desc    Invite/add user to group by email
 * @access  Private
 */
router.post(
  '/:id/invite',
  authenticate,
  [
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required')
      .isEmail()
      .withMessage('Must be a valid email address')
      .normalizeEmail(),
  ],
  groupController.inviteToGroup
);

/**
 * @route   POST /api/groups/:groupId/assignments/:assignmentId/confirm
 * @desc    Confirm assignment submission for group
 * @access  Private
 */
router.post(
  '/:groupId/assignments/:assignmentId/confirm',
  authenticate,
  groupController.confirmSubmission
);

module.exports = router;

