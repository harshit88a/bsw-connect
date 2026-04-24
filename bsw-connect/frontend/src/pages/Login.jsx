import { useState } from 'react'
import { getUserProfile } from '../api'
import './Login.css'

function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState('')
  const [matchingUsers, setMatchingUsers] = useState([])
  const [showMatches, setShowMatches] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const validateEmail = (value) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(value)
  }

  const handleEmailChange = (e) => {
    const value = e.target.value
    setEmail(value)
    setError('')
    setShowMatches(false)
  }

  const handleSearch = () => {
    setError('')
    setIsLoading(true)

    if (!email.trim()) {
      setError('Please enter your email')
      setIsLoading(false)
      return
    }

    if (!validateEmail(email)) {
      setError('Please enter a valid email address')
      setIsLoading(false)
      return
    }

    // Check backend (Firestore) for user profile — source of truth
    getUserProfile(email)
      .then(backendUser => {
        const user = {
          id: email,
          firstName: backendUser.firstName,
          lastName: backendUser.lastName,
          email: email,
          company: backendUser.company,
          companyStage: backendUser.stage,
          type: backendUser.role,
          lookingFor: backendUser.looking ? backendUser.looking.split(', ') : [],
          avatar: '👨‍💼',
          phoneNumber: backendUser.phoneNumber || '',
          bio: backendUser.bio || '',
          interests: []
        }
        setMatchingUsers([user])
        setShowMatches(true)
        setIsLoading(false)
      })
      .catch(() => {
        // Not found in backend → new user
        onLoginSuccess({ isNewUser: true, email: email })
        setIsLoading(false)
      })
  }

  const handleSelectUser = (user) => {
    onLoginSuccess({
      isNewUser: false,
      userId: user.id,
      user: user
    })
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !isLoading) {
      handleSearch()
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1>Buffalo Startup Week</h1>
          <p className="subtitle">Networking App</p>
        </div>

        {!showMatches ? (
          <div className="login-form">
            <p className="form-instruction">
              Enter your email to get started
            </p>

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={handleEmailChange}
                onKeyPress={handleKeyPress}
                placeholder="your@email.com"
                disabled={isLoading}
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <button
              className="submit-btn"
              onClick={handleSearch}
              disabled={isLoading}
            >
              {isLoading ? 'Searching...' : 'Continue'}
            </button>
          </div>
        ) : (
          <div className="matches-section">
            <h3>Select your profile</h3>
            <div className="matches-list">
              {matchingUsers.map(user => (
                <button
                  key={user.id}
                  className="match-item"
                  onClick={() => handleSelectUser(user)}
                >
                  <span className="match-avatar">{user.avatar}</span>
                  <div className="match-info">
                    <p className="match-name">{user.firstName} {user.lastName}</p>
                    <p className="match-role">
                      {user.type === 'investor' ? 'Investor' : 'Founder'} • {user.company}
                    </p>
                  </div>
                </button>
              ))}
            </div>
            <button
              className="back-btn"
              onClick={() => {
                setShowMatches(false)
                setMatchingUsers([])
                setEmail('')
              }}
            >
              Back
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Login
