import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { groupsAPI } from '../utils/api'
import InviteMemberModal from '../components/InviteMemberModal'
import ConfirmSubmissionModal from '../components/ConfirmSubmissionModal'

function GroupPage({ user }) {
  const { id } = useParams()
  const [group, setGroup] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [confirmingAssignment, setConfirmingAssignment] = useState(null)

  useEffect(() => {
    fetchGroup()
  }, [id])

  const fetchGroup = async () => {
    try {
      setLoading(true)
      const data = await groupsAPI.getById(id)
      setGroup(data.group)
    } catch (err) {
      setError(err.message || 'Failed to fetch group')
    } finally {
      setLoading(false)
    }
  }

  const handleMemberInvited = () => {
    setShowInviteModal(false)
    fetchGroup()
  }

  const handleConfirmSubmission = (assignment) => {
    setConfirmingAssignment(assignment)
  }

  const handleSubmissionConfirmed = () => {
    setConfirmingAssignment(null)
    fetchGroup()
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', { 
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
    return <div className="text-center py-8">Loading group...</div>
  }

  if (error) {
    return (
      <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded">
        {error}
      </div>
    )
  }

  if (!group) {
    return <div className="text-center py-8">Group not found</div>
  }

  // Calculate progress statistics
  const totalAssignments = group.assignments.length
  const confirmedAssignments = group.assignments.filter(a => a.submissionConfirmed).length
  const progressPercentage = totalAssignments > 0 ? ((confirmedAssignments / totalAssignments) * 100).toFixed(0) : 0

  return (
    <div className="px-4 py-6">
      <div className="mb-6">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <h2 className="text-3xl font-bold text-gray-900">{group.name}</h2>
            <p className="text-sm text-gray-600 mt-1">
              Created by {group.creatorName} on {formatDate(group.createdAt)}
            </p>
            
            {/* Progress Badge and Bar */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center space-x-3">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  progressPercentage >= 100 ? 'bg-green-100 text-green-800' :
                  progressPercentage >= 75 ? 'bg-blue-100 text-blue-800' :
                  progressPercentage >= 50 ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {progressPercentage >= 100 ? 'Complete' :
                   progressPercentage >= 75 ? 'On Track' :
                   progressPercentage >= 50 ? 'In Progress' :
                   'Needs Attention'}
                </span>
                <span className="text-sm font-medium text-gray-700">
                  {confirmedAssignments} / {totalAssignments} Assignments Completed
                </span>
              </div>
              
              {/* Progress Bar */}
              <div className="w-full max-w-md">
                <div className="flex items-center space-x-2">
                  <div className="flex-1 bg-gray-200 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full transition-all duration-500 ${
                        progressPercentage >= 100 ? 'bg-green-600' :
                        progressPercentage >= 75 ? 'bg-blue-600' :
                        progressPercentage >= 50 ? 'bg-yellow-500' :
                        'bg-red-500'
                      }`}
                      style={{ width: `${progressPercentage}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-semibold text-gray-700 w-12">
                    {progressPercentage}%
                  </span>
                </div>
              </div>
            </div>
          </div>
          {group.isMember && (
            <button
              onClick={() => setShowInviteModal(true)}
              className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700"
            >
              Invite Member
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Members Section */}
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Members</h3>
          <div className="space-y-3">
            {group.members.map((member) => (
              <div
                key={member.id}
                className="flex justify-between items-center p-3 bg-gray-50 rounded"
              >
                <div>
                  <p className="font-medium text-gray-900">{member.name}</p>
                  <p className="text-sm text-gray-600">{member.email}</p>
                </div>
                <span className={`px-3 py-1 text-xs rounded-full ${
                  member.role === 'Leader' 
                    ? 'bg-indigo-100 text-indigo-800' 
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {member.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Assignments Section */}
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Assignments</h3>
          {group.assignments.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No assignments yet</p>
          ) : (
            <div className="space-y-4">
              {group.assignments.map((assignment) => (
                <div
                  key={assignment.assignmentId}
                  className="border border-gray-200 rounded-lg p-4"
                >
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-semibold text-gray-900">{assignment.title}</h4>
                    {assignment.submissionConfirmed ? (
                      <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                        Confirmed
                      </span>
                    ) : (
                      <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                        Pending
                      </span>
                    )}
                  </div>
                  
                  {assignment.description && (
                    <p className="text-sm text-gray-600 mb-2">{assignment.description}</p>
                  )}
                  
                  <p className={`text-sm mb-3 ${isOverdue(assignment.dueDate) ? 'text-red-600 font-medium' : 'text-gray-700'}`}>
                    Due: {formatDate(assignment.dueDate)}
                    {isOverdue(assignment.dueDate) && ' (Overdue)'}
                  </p>

                  {assignment.submissionConfirmed ? (
                    <div className="text-xs text-gray-600">
                      Confirmed by {assignment.confirmedByName} on {formatDate(assignment.confirmedAt)}
                    </div>
                  ) : (
                    <div className="flex space-x-2">
                      {assignment.onedriveLink && (
                        <a
                          href={assignment.onedriveLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 text-center px-3 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                        >
                          Open OneDrive
                        </a>
                      )}
                      {group.isMember && (
                        <button
                          onClick={() => handleConfirmSubmission(assignment)}
                          className="flex-1 px-3 py-2 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                        >
                          Confirm Submission
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showInviteModal && (
        <InviteMemberModal
          groupId={id}
          onClose={() => setShowInviteModal(false)}
          onSuccess={handleMemberInvited}
        />
      )}

      {confirmingAssignment && (
        <ConfirmSubmissionModal
          groupId={id}
          assignment={confirmingAssignment}
          onClose={() => setConfirmingAssignment(null)}
          onSuccess={handleSubmissionConfirmed}
        />
      )}
    </div>
  )
}

export default GroupPage

