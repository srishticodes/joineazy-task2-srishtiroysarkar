import { useState } from 'react'
import { groupsAPI } from '../utils/api'

function ConfirmSubmissionModal({ groupId, assignment, onClose, onSuccess }) {
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleConfirm = async () => {
    setError('')
    setLoading(true)

    try {
      await groupsAPI.confirmSubmission(groupId, assignment.assignmentId)
      onSuccess()
    } catch (err) {
      setError(err.message || 'Failed to confirm submission')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 className="text-2xl font-bold text-gray-900 mb-4">
          Confirm Submission
        </h3>
        
        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded text-sm">
            {error}
          </div>
        )}

        <div className="mb-6">
          <p className="text-gray-700 mb-2">
            <span className="font-semibold">Assignment:</span> {assignment.title}
          </p>
          <p className="text-gray-700">
            <span className="font-semibold">Due:</span>{' '}
            {new Date(assignment.dueDate).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })}
          </p>
        </div>

        {step === 1 ? (
          <>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-yellow-800">
                WARNING: By clicking "I Have Submitted", you confirm that your group has completed and submitted this assignment.
              </p>
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                I Have Submitted
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-green-800 mb-2 font-medium">
                Final Confirmation
              </p>
              <p className="text-sm text-green-700">
                Click "Confirm" to mark this assignment as submitted. This action will notify your group members and the admin.
              </p>
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
              >
                {loading ? 'Confirming...' : 'Confirm'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default ConfirmSubmissionModal

