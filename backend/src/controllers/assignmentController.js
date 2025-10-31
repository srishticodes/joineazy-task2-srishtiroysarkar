const { validationResult } = require('express-validator');
const db = require('../db');

const createAssignment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, due_date, onedrive_link, assigned_to_all, assigned_group_ids } = req.body;
    const client = await db.getClient();
    
    try {
      await client.query('BEGIN');


      const assignmentResult = await client.query(
        `INSERT INTO assignments (title, description, due_date, onedrive_link, assigned_to_all, created_by_admin_id)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [title, description, due_date, onedrive_link, assigned_to_all !== false, req.user.id]
      );

      const assignment = assignmentResult.rows[0];

      if (!assigned_to_all && assigned_group_ids?.length > 0) {
        for (const groupId of assigned_group_ids) {
          await client.query(
            `INSERT INTO group_assignments (group_id, assignment_id) VALUES ($1, $2)`,
            [groupId, assignment.id]
          );
        }
      } else if (assigned_to_all) {
        const groupsResult = await client.query('SELECT id FROM groups');
        for (const group of groupsResult.rows) {
          await client.query(
            `INSERT INTO group_assignments (group_id, assignment_id) VALUES ($1, $2)`,
            [group.id, assignment.id]
          );
        }
      }

      await client.query('COMMIT');
      return res.status(201).json({ assignment });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Create assignment error:', error);
    return res.status(500).json({ error: 'Failed to create assignment' });
  }
};

const getAssignments = async (req, res) => {
  try {
    const { assigned_to } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    let query;
    let params;

    if (userRole === 'admin') {
      query = `
        SELECT 
          a.*,
          u.name as creator_name,
          COUNT(DISTINCT ga.group_id) as assigned_groups_count,
          COUNT(DISTINCT CASE WHEN ga.submission_confirmed = TRUE THEN ga.group_id END) as confirmed_groups_count,
          COALESCE(
            json_agg(
              DISTINCT jsonb_build_object('id', g.id, 'name', g.name)
            ) FILTER (WHERE g.id IS NOT NULL),
            '[]'
          ) as assigned_groups
        FROM assignments a
        LEFT JOIN users u ON a.created_by_admin_id = u.id
        LEFT JOIN group_assignments ga ON a.id = ga.assignment_id
        LEFT JOIN groups g ON ga.group_id = g.id
        GROUP BY a.id, u.name
        ORDER BY a.due_date DESC
      `;
      params = [];
    } else {
      query = `
        SELECT DISTINCT ON (a.id)
          a.*,
          u.name as creator_name,
          ga.submission_confirmed,
          ga.confirmed_at,
          ga.confirmed_by_student_id,
          cu.name as confirmed_by_name
        FROM assignments a
        LEFT JOIN users u ON a.created_by_admin_id = u.id
        LEFT JOIN group_assignments ga ON a.id = ga.assignment_id
        LEFT JOIN group_members gm ON ga.group_id = gm.group_id AND gm.student_id = $1
        LEFT JOIN users cu ON ga.confirmed_by_student_id = cu.id
        WHERE gm.student_id = $1 OR a.assigned_to_all = TRUE
        ORDER BY a.id, a.due_date DESC
      `;
      params = [userId];
    }

    const result = await db.query(query, params);

    const assignments = result.rows.map(row => {
      const assignedGroups = Array.isArray(row.assigned_groups) 
        ? row.assigned_groups 
        : (typeof row.assigned_groups === 'string' ? JSON.parse(row.assigned_groups) : []);
      
      return {
        id: row.id,
        title: row.title,
        description: row.description,
        dueDate: row.due_date,
        onedriveLink: row.onedrive_link,
        assignedToAll: Boolean(row.assigned_to_all),
        createdByAdminId: row.created_by_admin_id,
        createdAt: row.created_at,
        creatorName: row.creator_name,
        assignedGroupsCount: parseInt(row.assigned_groups_count || 0),
        confirmedGroupsCount: parseInt(row.confirmed_groups_count || 0),
        assignedGroups: assignedGroups,
        submissionConfirmed: row.submission_confirmed,
        confirmedAt: row.confirmed_at,
        confirmedByStudentId: row.confirmed_by_student_id,
        confirmedByName: row.confirmed_by_name
      };
    });

    return res.json({ assignments });
  } catch (error) {
    console.error('Get assignments error:', error);
    return res.status(500).json({ error: 'Failed to fetch assignments' });
  }
};

const getAssignmentById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `SELECT 
        a.*,
        u.name as creator_name
       FROM assignments a
       LEFT JOIN users u ON a.created_by_admin_id = u.id
       WHERE a.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Assignment not found' });
    }

    return res.json({ assignment: result.rows[0] });
  } catch (error) {
    console.error('Get assignment error:', error);
    return res.status(500).json({ error: 'Failed to fetch assignment' });
  }
};

const updateAssignment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { title, description, due_date, onedrive_link, assigned_to_all } = req.body;

    const result = await db.query(
      `UPDATE assignments 
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           due_date = COALESCE($3, due_date),
           onedrive_link = COALESCE($4, onedrive_link),
           assigned_to_all = COALESCE($5, assigned_to_all)
       WHERE id = $6
       RETURNING *`,
      [title, description, due_date, onedrive_link, assigned_to_all, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Assignment not found' });
    }

    // Try to create notifications (non-blocking)
    try {
      const studentsQuery = `
        SELECT DISTINCT u.id
        FROM users u
        JOIN group_members gm ON u.id = gm.student_id
        JOIN group_assignments ga ON gm.group_id = ga.group_id
        WHERE ga.assignment_id = $1 AND u.role = 'student'
      `;
      const students = await db.query(studentsQuery, [id]);

      for (const student of students.rows) {
        await db.query(
          `INSERT INTO notifications (user_id, title, message, type, related_assignment_id)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            student.id,
            `Assignment Updated: ${result.rows[0].title}`,
            `The assignment has been updated. Please check the new details.`,
            'info',
            result.rows[0].id
          ]
        );
      }
    } catch (notifError) {
      // Notification creation failed (non-critical, continue with assignment update)
    }

    return res.json({ assignment: result.rows[0] });
  } catch (error) {
    console.error('Update assignment error:', error);
    return res.status(500).json({ error: 'Failed to update assignment' });
  }
};

const deleteAssignment = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query('DELETE FROM assignments WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Assignment not found' });
    }

    return res.json({ message: 'Assignment deleted', id: result.rows[0].id });
  } catch (error) {
    console.error('Delete assignment error:', error);
    return res.status(500).json({ error: 'Failed to delete assignment' });
  }
};

module.exports = {
  createAssignment,
  getAssignments,
  getAssignmentById,
  updateAssignment,
  deleteAssignment,
};

