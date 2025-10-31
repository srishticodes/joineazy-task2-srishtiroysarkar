const express = require('express');
const { body } = require('express-validator');
const assignmentController = require('../controllers/assignmentController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   POST /api/assignments
 * @desc    Create a new assignment (Admin only)
 * @access  Private (Admin)
 */
router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ max: 255 })
      .withMessage('Title must not exceed 255 characters'),
    
    body('description')
      .optional()
      .trim(),
    
    body('due_date')
      .notEmpty()
      .withMessage('Due date is required')
      .isISO8601()
      .withMessage('Due date must be a valid ISO 8601 date'),
    
    body('onedrive_link')
      .optional({ checkFalsy: true })
      .trim()
      .isURL()
      .withMessage('OneDrive link must be a valid URL'),
    
    body('assigned_to_all')
      .optional()
      .isBoolean()
      .withMessage('assigned_to_all must be a boolean'),
    
    body('assigned_group_ids')
      .optional()
      .isArray()
      .withMessage('assigned_group_ids must be an array'),
  ],
  assignmentController.createAssignment
);

/**
 * @route   GET /api/assignments
 * @desc    Get all assignments (filtered by user role)
 * @access  Private
 */
router.get('/', authenticate, assignmentController.getAssignments);

/**
 * @route   GET /api/assignments/:id
 * @desc    Get assignment by ID
 * @access  Private
 */
router.get('/:id', authenticate, assignmentController.getAssignmentById);

/**
 * @route   PUT /api/assignments/:id
 * @desc    Update an assignment (Admin only)
 * @access  Private (Admin)
 */
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  [
    body('title')
      .optional()
      .trim()
      .isLength({ max: 255 })
      .withMessage('Title must not exceed 255 characters'),
    
    body('description')
      .optional()
      .trim(),
    
    body('due_date')
      .optional()
      .isISO8601()
      .withMessage('Due date must be a valid ISO 8601 date'),
    
    body('onedrive_link')
      .optional({ checkFalsy: true })
      .trim()
      .isURL()
      .withMessage('OneDrive link must be a valid URL'),
    
    body('assigned_to_all')
      .optional()
      .isBoolean()
      .withMessage('assigned_to_all must be a boolean'),
  ],
  assignmentController.updateAssignment
);

/**
 * @route   DELETE /api/assignments/:id
 * @desc    Delete an assignment (Admin only)
 * @access  Private (Admin)
 */
router.delete('/:id', authenticate, requireAdmin, assignmentController.deleteAssignment);

module.exports = router;

