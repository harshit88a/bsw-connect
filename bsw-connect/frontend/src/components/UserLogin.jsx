import { useState } from 'react'
import './UserLogin.css'

function UserLogin({ onLogin, attendees }) {
  const [selectedUser, setSelectedUser] = useState(null)

  const handleLogin = (attendee) => {
    onLogin(attendee)
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1>🌊 Buffalo Startup Week</h1>
          <p>Welcome to the networking app!</p>
          <p className="subtitle">Scan the QR code at the event or select your profile below</p>
        </div>

        <div className="qr-section">
          <p className="qr-label">👇 Or select your profile:</p>
        </div>

        <div className="attendee-list">
          {attendees.map(attendee => (
            <button
              key={attendee.id}
              className="attendee-option"
              onClick={() => handleLogin(attendee)}
            >
              <span className="option-avatar">{attendee.avatar}</span>
              <div className="option-content">
                <p className="option-name">{attendee.name}</p>
                <p className="option-details">
                  {attendee.type === 'investor' ? '💰 Investor' : '🚀 Founder'} • {attendee.company}
                </p>
              </div>
              <span className="arrow">→</span>
            </button>
          ))}
        </div>

        <div className="admin-section">
          <button className="admin-add-btn" onClick={() => {
            // This would normally open admin panel
            // For now, show a demo admin profile
            onLogin({
              id: 999,
              name: 'Event Organizer',
              type: 'admin',
              company: 'BSW Team',
              stage: 'Admin',
              lookingFor: 'Managing the event',
              status: 'available',
              avatar: '👤'
            })
          }}>
            ⚙️ Admin Access
          </button>
        </div>
      </div>
    </div>
  )
}

export default UserLogin
