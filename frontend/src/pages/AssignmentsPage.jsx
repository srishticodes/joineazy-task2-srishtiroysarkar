import { useState, useEffect } from 'react'
import { assignmentsAPI } from '../utils/api'
import CreateAssignmentModal from '../components/CreateAssignmentModal'
import EditAssignmentModal from '../components/EditAssignmentModal'

function AssignmentsPage({ user }) {
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingAssignment, setEditingAssignment] = useState(null)

  useEffect(() => {
    fetchAssignments()
  }, [])

  const fetchAssignments = async () => {
    try {
      setLoading(true)
      const data = await assignmentsAPI.getAll()
      setAssignments(data.assignments)
    } catch (err) {
      setError(err.message || 'Failed to fetch assignments')
    } finally {
      setLoading(false)
    }
  }

  const handleAssignmentCreated = () => {
    setShowCreateModal(false)
    fetchAssignments()
  }

  const handleAssignmentUpdated = () => {
    setEditingAssignment(null)
    fetchAssignments()
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this assignment?')) {
      return
    }

    try {
      await assignmentsAPI.delete(id)
      fetchAssignments()
    } catch (err) {
      setError(err.message || 'Failed to delete assignment')
    }
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const isOverdue = (dueDate) => {
    return new Date(dueDate) < new Date()
  }

  if (loading) {
    return <div className="text-center py-8">Loading assignments...</div>
  }

  return (
    <div className="px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-900">Assignments</h2>
        {user.role === 'admin' && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700"
          >
            Create Assignment
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {assignments.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-500">No assignments available</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {assignments.map((assignment) => (
            <div
              key={assignment.id}
              className="bg-white shadow rounded-lg p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {assignment.title}
                  </h3>
                  <p className="text-gray-600 mb-3">{assignment.description}</p>
                  
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <span className={`font-medium ${isOverdue(assignment.dueDate) ? 'text-red-600' : 'text-gray-700'}`}>
                      Due: {formatDate(assignment.dueDate)}
                      {isOverdue(assignment.dueDate) && ' (Overdue)'}
                    </span>
                    <span>Created by: {assignment.creatorName}</span>
                    {user.role === 'admin' && (
                      <span className="text-indigo-600">
                        {assignment.confirmedGroupsCount}/{assignment.assignedGroupsCount} confirmed
                      </span>
                    )}
                  </div>

                      {user.role === 'student' && assignment.submissionConfirmed && (
                        <div className="mt-3 inline-flex items-center px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full">
                          Confirmed by {assignment.confirmedByName}
                        </div>
                      )}
                </div>

                <div className="flex flex-col space-y-2 ml-4">
                  {assignment.onedriveLink && (
                    <a
                      href={assignment.onedriveLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
                    >
                      Open OneDrive
                    </a>
                  )}
                  {user.role === 'admin' && (
                    <>
                          <button
                            onClick={() => setEditingAssignment(assignment)}
                            className="inline-flex items-center justify-center px-4 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(assignment.id)}
                            className="inline-flex items-center justify-center px-4 py-2 bg-red-600 text-white text-sm rounded-md hover:bg-red-700"
                          >
                            Delete
                          </button>
                      {assignment.assignedToAll ? (
                        <span className="px-3 py-1 text-xs text-center rounded-full bg-purple-100 text-purple-800">
                          All Groups
                        </span>
                      ) : assignment.assignedGroups && assignment.assignedGroups.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {assignment.assignedGroups.map((group) => (
                            <span
                              key={group.id}
                              className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800"
                            >
                              {group.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="px-3 py-1 text-xs text-center rounded-full bg-gray-100 text-gray-600">
                          No Groups
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreateModal && user.role === 'admin' && (
        <CreateAssignmentModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleAssignmentCreated}
        />
      )}

      {editingAssignment && user.role === 'admin' && (
        <EditAssignmentModal
          assignment={editingAssignment}
          onClose={() => setEditingAssignment(null)}
          onSuccess={handleAssignmentUpdated}
        />
      )}
    </div>
  )
}

export default AssignmentsPage

