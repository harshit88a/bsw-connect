import { useState, useEffect } from 'react'
import './App.css'
import Login from './pages/Login'
import CreateProfile from './pages/CreateProfile'
import AttendeesHome from './pages/AttendeesHome'
import AdminDashboard from './pages/AdminDashboard'
import AdminPassword from './pages/AdminPassword'

function App() {
  const [currentPage, setCurrentPage] = useState('login')
  const [currentUser, setCurrentUser] = useState(null)
  const [loginData, setLoginData] = useState(null)
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false)
  const [section, setSection] = useState('attendees') // 'attendees' or 'admin'

  // Update page title based on current page
  useEffect(() => {
    if (section === 'admin') {
      if (!isAdminAuthenticated) {
        document.title = 'Admin Login - Buffalo Startup Week'
      } else {
        document.title = 'Admin Dashboard - Buffalo Startup Week'
      }
    } else {
      if (currentPage === 'login') {
        document.title = 'Login - Buffalo Startup Week'
      } else if (currentPage === 'createProfile') {
        document.title = 'Create Profile - Buffalo Startup Week'
      } else if (currentPage === 'attendeesHome') {
        document.title = `Welcome ${currentUser?.firstName || ''} - Buffalo Startup Week`
      }
    }
  }, [section, currentPage, isAdminAuthenticated, currentUser])

  // Parse URL hash on mount and on hash change
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1) // Remove #
      
      if (hash.includes('/admin')) {
        setSection('admin')
        // Reset attendee state when going to admin
        setCurrentUser(null)
        setLoginData(null)
        setCurrentPage('login')
      } else {
        // Default to attendees section
        setSection('attendees')
        setIsAdminAuthenticated(false)
      }
    }

    handleHashChange()
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  // Handle attendee login
  const handleAttendeeLogin = (data) => {
    if (data.isNewUser) {
      // New user - go to profile creation
      setLoginData(data)
      setCurrentPage('createProfile')
    } else {
      // Returning user - go to home
      const user = data.user
      setCurrentUser(user)
      setCurrentPage('attendeesHome')
    }
  }

  // Handle profile creation
  const handleProfileCreated = (newUser) => {
    setCurrentUser(newUser)
    setCurrentPage('attendeesHome')
  }

  // Handle logout from attendees
  const handleLogout = () => {
    setCurrentUser(null)
    setLoginData(null)
    setCurrentPage('login')
  }

  // Handle back to login from profile creation
  const handleBackToLogin = () => {
    setLoginData(null)
    setCurrentPage('login')
  }

  // Handle admin password authentication
  const handleAdminAccess = (isAuthenticated) => {
    setIsAdminAuthenticated(isAuthenticated)
  }

  // Handle admin logout
  const handleAdminLogout = () => {
    setIsAdminAuthenticated(false)
    window.location.hash = '#/attendees'
  }

  return (
    <div className="app">
      {section === 'attendees' && (
        <>
          {currentPage === 'login' && (
            <Login 
              onLoginSuccess={handleAttendeeLogin}
            />
          )}

          {currentPage === 'createProfile' && loginData && (
            <CreateProfile
              email={loginData.email}
              onProfileCreated={handleProfileCreated}
              onBackToLogin={handleBackToLogin}
            />
          )}

          {currentPage === 'attendeesHome' && currentUser && (
            <AttendeesHome
              user={currentUser}
              onLogout={handleLogout}
            />
          )}
        </>
      )}

      {section === 'admin' && (
        <>
          {!isAdminAuthenticated ? (
            <AdminPassword onAdminAccess={handleAdminAccess} />
          ) : (
            <AdminDashboard onLogout={handleAdminLogout} />
          )}
        </>
      )}
    </div>
  )
}

export default App
