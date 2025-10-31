const db = require('../db');

/**
 * Get analytics data for admin dashboard
 * GET /api/analytics
 */
const getAnalytics = async (req, res) => {
  try {
    // Summary counts
    const summaryQuery = `
      SELECT 
        (SELECT COUNT(*) FROM users WHERE role = 'student') as total_students,
        (SELECT COUNT(*) FROM groups) as total_groups,
        (SELECT COUNT(*) FROM assignments) as total_assignments,
        (SELECT COUNT(*) FROM group_assignments WHERE submission_confirmed = TRUE) as total_submissions
    `;
    const summary = await db.query(summaryQuery);

    // Group-wise submission status
    const groupStatsQuery = `
      SELECT 
        g.id,
        g.name as group_name,
        COUNT(DISTINCT ga.assignment_id) as total_assignments,
        COUNT(DISTINCT CASE WHEN ga.submission_confirmed = TRUE THEN ga.assignment_id END) as confirmed_assignments,
        ROUND(
          (COUNT(DISTINCT CASE WHEN ga.submission_confirmed = TRUE THEN ga.assignment_id END)::numeric / 
          NULLIF(COUNT(DISTINCT ga.assignment_id), 0) * 100), 2
        ) as completion_percentage,
        COUNT(DISTINCT gm.student_id) as member_count
      FROM groups g
      LEFT JOIN group_assignments ga ON g.id = ga.group_id
      LEFT JOIN group_members gm ON g.id = gm.group_id
      GROUP BY g.id, g.name
      ORDER BY completion_percentage DESC NULLS LAST, g.name
    `;
    const groupStats = await db.query(groupStatsQuery);

    // Assignment-wise submission status
    const assignmentStatsQuery = `
      SELECT 
        a.id,
        a.title,
        a.due_date,
        COUNT(DISTINCT ga.group_id) as assigned_groups,
        COUNT(DISTINCT CASE WHEN ga.submission_confirmed = TRUE THEN ga.group_id END) as confirmed_groups,
        ROUND(
          (COUNT(DISTINCT CASE WHEN ga.submission_confirmed = TRUE THEN ga.group_id END)::numeric / 
          NULLIF(COUNT(DISTINCT ga.group_id), 0) * 100), 2
        ) as completion_percentage
      FROM assignments a
      LEFT JOIN group_assignments ga ON a.id = ga.assignment_id
      GROUP BY a.id, a.title, a.due_date
      ORDER BY a.due_date DESC
    `;
    const assignmentStats = await db.query(assignmentStatsQuery);

    // Student participation (students who confirmed at least one submission)
    const studentParticipationQuery = `
      SELECT 
        COUNT(DISTINCT confirmed_by_student_id) as active_students,
        (SELECT COUNT(*) FROM users WHERE role = 'student') as total_students
      FROM group_assignments
      WHERE submission_confirmed = TRUE AND confirmed_by_student_id IS NOT NULL
    `;
    const participation = await db.query(studentParticipationQuery);

    // Student-wise submission status
    const studentStatsQuery = `
      SELECT 
        u.id,
        u.name as student_name,
        u.email,
        COUNT(DISTINCT gm.group_id) as groups_count,
        COUNT(DISTINCT ga.assignment_id) FILTER (WHERE ga.assignment_id IS NOT NULL) as total_assignments,
        COUNT(DISTINCT ga.assignment_id) FILTER (WHERE ga.submission_confirmed = TRUE) as confirmed_assignments,
        COUNT(DISTINCT ga.assignment_id) FILTER (WHERE ga.confirmed_by_student_id = u.id) as personally_confirmed,
        ROUND(
          (COUNT(DISTINCT ga.assignment_id) FILTER (WHERE ga.submission_confirmed = TRUE)::numeric / 
          NULLIF(COUNT(DISTINCT ga.assignment_id) FILTER (WHERE ga.assignment_id IS NOT NULL), 0) * 100), 2
        ) as completion_percentage
      FROM users u
      LEFT JOIN group_members gm ON u.id = gm.student_id
      LEFT JOIN group_assignments ga ON gm.group_id = ga.group_id
      WHERE u.role = 'student'
      GROUP BY u.id, u.name, u.email
      ORDER BY completion_percentage DESC NULLS LAST, u.name
    `;
    const studentStats = await db.query(studentStatsQuery);

    // Recent confirmations
    const recentConfirmationsQuery = `
      SELECT 
        u.name as student_name,
        g.name as group_name,
        a.title as assignment_title,
        ga.confirmed_at
      FROM group_assignments ga
      JOIN users u ON ga.confirmed_by_student_id = u.id
      JOIN groups g ON ga.group_id = g.id
      JOIN assignments a ON ga.assignment_id = a.id
      WHERE ga.submission_confirmed = TRUE
      ORDER BY ga.confirmed_at DESC
      LIMIT 10
    `;
    const recentConfirmations = await db.query(recentConfirmationsQuery);

    return res.json({
      summary: summary.rows[0],
      groupStats: groupStats.rows,
      assignmentStats: assignmentStats.rows,
      studentStats: studentStats.rows,
      participation: participation.rows[0],
      recentConfirmations: recentConfirmations.rows,
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    return res.status(500).json({ error: 'Failed to fetch analytics' });
  }
};

module.exports = {
  getAnalytics,
};

