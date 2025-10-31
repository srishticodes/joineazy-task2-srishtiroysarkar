const { validationResult } = require('express-validator');
const db = require('../db');

/**
 * Create a new group (Students only)
 * POST /api/groups
 * Body: { name, members: [emails or ids] }
 */
const createGroup = async (req, res) => {
  try {
    // Validate input
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const { name, members } = req.body;
    const creatorId = req.user.id;

    // Verify creator is a student
    if (req.user.role !== 'student') {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Only students can create groups',
      });
    }

    const client = await db.getClient();

    try {
      await client.query('BEGIN');

      // Create group
      const groupResult = await client.query(
        `INSERT INTO groups (name, created_by_user_id, created_at)
         VALUES ($1, $2, CURRENT_TIMESTAMP)
         RETURNING *`,
        [name, creatorId]
      );

      const group = groupResult.rows[0];

      // Add creator as first member (Leader)
      await client.query(
        `INSERT INTO group_members (group_id, student_id, role_in_group, joined_at)
         VALUES ($1, $2, $3, CURRENT_TIMESTAMP)`,
        [group.id, creatorId, 'Leader']
      );

      // Add other members if provided
      if (members && members.length > 0) {
        for (const member of members) {
          let userId;

          // Check if member is email or ID
          if (typeof member === 'string' && member.includes('@')) {
            // It's an email
            const userResult = await client.query(
              'SELECT id, role FROM users WHERE email = $1',
              [member.toLowerCase()]
            );

            if (userResult.rows.length === 0) {
              await client.query('ROLLBACK');
              return res.status(400).json({
                error: 'User not found',
                message: `No user found with email: ${member}`,
              });
            }

            if (userResult.rows[0].role !== 'student') {
              await client.query('ROLLBACK');
              return res.status(400).json({
                error: 'Invalid member',
                message: `User ${member} is not a student`,
              });
            }

            userId = userResult.rows[0].id;
          } else {
            // It's an ID
            userId = parseInt(member);
            
            const userResult = await client.query(
              'SELECT role FROM users WHERE id = $1',
              [userId]
            );

            if (userResult.rows.length === 0) {
              await client.query('ROLLBACK');
              return res.status(400).json({
                error: 'User not found',
                message: `No user found with ID: ${userId}`,
              });
            }

            if (userResult.rows[0].role !== 'student') {
              await client.query('ROLLBACK');
              return res.status(400).json({
                error: 'Invalid member',
                message: `User with ID ${userId} is not a student`,
              });
            }
          }

          // Skip if user is already the creator
          if (userId === creatorId) continue;

          // Add member to group
          await client.query(
            `INSERT INTO group_members (group_id, student_id, role_in_group, joined_at)
             VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
             ON CONFLICT (group_id, student_id) DO NOTHING`,
            [group.id, userId, 'Member']
          );
        }
      }

      // Create group_assignments for all existing assignments that are assigned_to_all
      const assignmentsResult = await client.query(
        'SELECT id FROM assignments WHERE assigned_to_all = TRUE'
      );

      for (const assignment of assignmentsResult.rows) {
        await client.query(
          `INSERT INTO group_assignments (group_id, assignment_id, submission_confirmed)
           VALUES ($1, $2, FALSE)`,
          [group.id, assignment.id]
        );
      }

      await client.query('COMMIT');

      // Fetch complete group data with members
      const membersResult = await client.query(
        `SELECT u.id, u.name, u.email, gm.role_in_group, gm.joined_at
         FROM group_members gm
         JOIN users u ON gm.student_id = u.id
         WHERE gm.group_id = $1
         ORDER BY gm.joined_at`,
        [group.id]
      );

      return res.status(201).json({
        message: 'Group created successfully',
        group: {
          id: group.id,
          name: group.name,
          createdBy: group.created_by_user_id,
          createdAt: group.created_at,
          members: membersResult.rows.map(m => ({
            id: m.id,
            name: m.name,
            email: m.email,
            role: m.role_in_group,
            joinedAt: m.joined_at,
          })),
        },
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Create group error:', error);
    return res.status(500).json({
      error: 'Failed to create group',
      message: error.message,
    });
  }
};

/**
 * Get all groups for current user
 * GET /api/groups
 */
const getGroups = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await db.query(
      `SELECT DISTINCT
        g.*,
        u.name as creator_name,
        COUNT(DISTINCT gm.student_id) as member_count
       FROM groups g
       LEFT JOIN users u ON g.created_by_user_id = u.id
       LEFT JOIN group_members gm ON g.id = gm.group_id
       WHERE gm.student_id = $1 OR g.created_by_user_id = $1
       GROUP BY g.id, u.name
       ORDER BY g.created_at DESC`,
      [userId]
    );

    return res.status(200).json({
      groups: result.rows.map(g => ({
        id: g.id,
        name: g.name,
        createdBy: g.created_by_user_id,
        creatorName: g.creator_name,
        createdAt: g.created_at,
        memberCount: parseInt(g.member_count),
      })),
    });
  } catch (error) {
    console.error('Get groups error:', error);
    return res.status(500).json({
      error: 'Failed to fetch groups',
      message: error.message,
    });
  }
};

/**
 * Get group by ID with members and assignments
 * GET /api/groups/:id
 */
const getGroupById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Get group details
    const groupResult = await db.query(
      `SELECT g.*, u.name as creator_name
       FROM groups g
       LEFT JOIN users u ON g.created_by_user_id = u.id
       WHERE g.id = $1`,
      [id]
    );

    if (groupResult.rows.length === 0) {
      return res.status(404).json({
        error: 'Group not found',
      });
    }

    const group = groupResult.rows[0];

    // Check if user is a member
    const memberCheckResult = await db.query(
      'SELECT id FROM group_members WHERE group_id = $1 AND student_id = $2',
      [id, userId]
    );

    const isMember = memberCheckResult.rows.length > 0;

    // Get members
    const membersResult = await db.query(
      `SELECT u.id, u.name, u.email, gm.role_in_group, gm.joined_at
       FROM group_members gm
       JOIN users u ON gm.student_id = u.id
       WHERE gm.group_id = $1
       ORDER BY gm.joined_at`,
      [id]
    );

    // Get group assignments with assignment details
    const assignmentsResult = await db.query(
      `SELECT 
        ga.*,
        a.title,
        a.description,
        a.due_date,
        a.onedrive_link,
        a.created_at,
        cu.name as confirmed_by_name
       FROM group_assignments ga
       JOIN assignments a ON ga.assignment_id = a.id
       LEFT JOIN users cu ON ga.confirmed_by_student_id = cu.id
       WHERE ga.group_id = $1
       ORDER BY a.due_date DESC`,
      [id]
    );

    return res.status(200).json({
      group: {
        id: group.id,
        name: group.name,
        createdBy: group.created_by_user_id,
        creatorName: group.creator_name,
        createdAt: group.created_at,
        isMember,
        members: membersResult.rows.map(m => ({
          id: m.id,
          name: m.name,
          email: m.email,
          role: m.role_in_group,
          joinedAt: m.joined_at,
        })),
        assignments: assignmentsResult.rows.map(a => ({
          id: a.id,
          groupAssignmentId: a.id,
          assignmentId: a.assignment_id,
          title: a.title,
          description: a.description,
          dueDate: a.due_date,
          onedriveLink: a.onedrive_link,
          submissionConfirmed: a.submission_confirmed,
          confirmedByStudentId: a.confirmed_by_student_id,
          confirmedByName: a.confirmed_by_name,
          confirmedAt: a.confirmed_at,
          createdAt: a.created_at,
        })),
      },
    });
  } catch (error) {
    console.error('Get group error:', error);
    return res.status(500).json({
      error: 'Failed to fetch group',
      message: error.message,
    });
  }
};

/**
 * Invite/add user to group
 * POST /api/groups/:id/invite
 * Body: { email }
 */
const inviteToGroup = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const { id } = req.params;
    const { email } = req.body;
    const currentUserId = req.user.id;

    // Verify group exists and user is a member
    const memberCheck = await db.query(
      'SELECT id FROM group_members WHERE group_id = $1 AND student_id = $2',
      [id, currentUserId]
    );

    if (memberCheck.rows.length === 0) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You must be a member of the group to invite others',
      });
    }

    // Find user by email
    const userResult = await db.query(
      'SELECT id, name, email, role FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        error: 'User not found',
        message: `No user found with email: ${email}`,
      });
    }

    const user = userResult.rows[0];

    if (user.role !== 'student') {
      return res.status(400).json({
        error: 'Invalid user',
        message: 'Only students can be added to groups',
      });
    }

    // Add user to group
    try {
      const result = await db.query(
        `INSERT INTO group_members (group_id, student_id, role_in_group, joined_at)
         VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
         RETURNING *`,
        [id, user.id, 'Member']
      );

      return res.status(201).json({
        message: 'User added to group successfully',
        member: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: 'Member',
          joinedAt: result.rows[0].joined_at,
        },
      });
    } catch (error) {
      if (error.code === '23505') { // Unique constraint violation
        return res.status(409).json({
          error: 'User already in group',
          message: 'This user is already a member of the group',
        });
      }
      throw error;
    }
  } catch (error) {
    console.error('Invite to group error:', error);
    return res.status(500).json({
      error: 'Failed to add user to group',
      message: error.message,
    });
  }
};

/**
 * Confirm assignment submission for a group
 * POST /api/groups/:groupId/assignments/:assignmentId/confirm
 * Body: { confirmed_by_student_id }
 */
const confirmSubmission = async (req, res) => {
  try {
    const { groupId, assignmentId } = req.params;
    const userId = req.user.id;

    // Verify user is a member of the group
    const memberCheck = await db.query(
      'SELECT id FROM group_members WHERE group_id = $1 AND student_id = $2',
      [groupId, userId]
    );

    if (memberCheck.rows.length === 0) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You must be a member of this group to confirm submissions',
      });
    }

    // Check if group_assignment exists
    const gaCheck = await db.query(
      'SELECT id FROM group_assignments WHERE group_id = $1 AND assignment_id = $2',
      [groupId, assignmentId]
    );

    if (gaCheck.rows.length === 0) {
      return res.status(404).json({
        error: 'Assignment not found',
        message: 'This assignment is not assigned to this group',
      });
    }

    // Update group_assignment
    const result = await db.query(
      `UPDATE group_assignments
       SET submission_confirmed = TRUE,
           confirmed_by_student_id = $1,
           confirmed_at = CURRENT_TIMESTAMP
       WHERE group_id = $2 AND assignment_id = $3
       RETURNING *`,
      [userId, groupId, assignmentId]
    );

    const groupAssignment = result.rows[0];

    // Get confirmer details
    const userResult = await db.query(
      'SELECT name, email FROM users WHERE id = $1',
      [userId]
    );

    return res.status(200).json({
      message: 'Submission confirmed successfully',
      groupAssignment: {
        id: groupAssignment.id,
        groupId: groupAssignment.group_id,
        assignmentId: groupAssignment.assignment_id,
        submissionConfirmed: groupAssignment.submission_confirmed,
        confirmedByStudentId: groupAssignment.confirmed_by_student_id,
        confirmedByName: userResult.rows[0].name,
        confirmedAt: groupAssignment.confirmed_at,
      },
    });
  } catch (error) {
    console.error('Confirm submission error:', error);
    return res.status(500).json({
      error: 'Failed to confirm submission',
      message: error.message,
    });
  }
};

module.exports = {
  createGroup,
  getGroups,
  getGroupById,
  inviteToGroup,
  confirmSubmission,
};

