import { Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import LoginPage from './pages/LoginPage'
import AssignmentsPage from './pages/AssignmentsPage'
import GroupPage from './pages/GroupPage'
import GroupsListPage from './pages/GroupsListPage'
import AnalyticsDashboard from './pages/AnalyticsDashboard'
import NotificationBell from './components/NotificationBell'
import { getUser, removeAuthToken } from './utils/api'

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const currentUser = getUser()
    setUser(currentUser)
    setLoading(false)
  }, [])

  const handleLogout = () => {
    removeAuthToken()
    setUser(null)
    navigate('/login')
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {user && (
        <nav className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex space-x-8">
                <Link
                  to="/assignments"
                  className="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-900 hover:text-indigo-600"
                >
                  Assignments
                </Link>
                {user.role === 'student' && (
                  <Link
                    to="/groups"
                    className="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-900 hover:text-indigo-600"
                  >
                    My Groups
                  </Link>
                )}
                {user.role === 'admin' && (
                  <Link
                    to="/analytics"
                    className="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-900 hover:text-indigo-600"
                  >
                    📊 Analytics
                  </Link>
                )}
              </div>
              <div className="flex items-center space-x-4">
                <NotificationBell user={user} />
                <span className="text-sm text-gray-700">
                  {user.name} <span className="text-gray-500">({user.role})</span>
                </span>
                <button
                  onClick={handleLogout}
                  className="text-sm text-red-600 hover:text-red-800"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </nav>
      )}

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/assignments" /> : <LoginPage setUser={setUser} />} />
          <Route path="/assignments" element={user ? <AssignmentsPage user={user} /> : <Navigate to="/login" />} />
          <Route path="/groups" element={user ? <GroupsListPage user={user} /> : <Navigate to="/login" />} />
          <Route path="/groups/:id" element={user ? <GroupPage user={user} /> : <Navigate to="/login" />} />
          <Route path="/analytics" element={user?.role === 'admin' ? <AnalyticsDashboard /> : <Navigate to="/login" />} />
          <Route path="/" element={<Navigate to={user ? "/assignments" : "/login"} />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
