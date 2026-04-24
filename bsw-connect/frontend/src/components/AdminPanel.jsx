import { useState } from 'react'
import './AdminPanel.css'

function AdminPanel({ onAddAttendee, onBack, attendees }) {
  const [formData, setFormData] = useState({
    name: '',
    type: 'founder',
    company: '',
    stage: '',
    lookingFor: '',
    avatar: '👨‍💼'
  })

  const [error, setError] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    // Validation
    if (!formData.name.trim()) {
      setError('Name is required')
      return
    }
    if (!formData.company.trim()) {
      setError('Company name is required')
      return
    }
    if (!formData.stage.trim()) {
      setError('Stage is required')
      return
    }
    if (!formData.lookingFor.trim()) {
      setError('Looking for is required')
      return
    }

    onAddAttendee({
      ...formData,
      status: 'available'
    })

    // Reset form
    setFormData({
      name: '',
      type: 'founder',
      company: '',
      stage: '',
      lookingFor: '',
      avatar: '👨‍💼'
    })

    setError('')
  }

  const avatarOptions = ['👨‍💼', '👩‍💼', '👨‍💻', '👩‍💻', '👨‍🔬', '👩‍🔬', '👨‍🏫', '👩‍🏫']

  return (
    <div className="admin-container">
      <div className="admin-header">
        <button className="back-btn" onClick={onBack}>← Back</button>
        <h1>Manage Attendees</h1>
        <div></div>
      </div>

      <div className="admin-content">
        <div className="form-section">
          <h2>Add New Attendee</h2>
          <form onSubmit={handleSubmit} className="admin-form">
            <div className="form-group">
              <label>Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter attendee name"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Avatar</label>
                <div className="avatar-picker">
                  {avatarOptions.map(avatar => (
                    <button
                      key={avatar}
                      type="button"
                      className={`avatar-option ${formData.avatar === avatar ? 'selected' : ''}`}
                      onClick={() => setFormData(prev => ({ ...prev, avatar }))}
                    >
                      {avatar}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Type *</label>
                <select name="type" value={formData.type} onChange={handleChange}>
                  <option value="founder">🚀 Founder</option>
                  <option value="investor">💰 Investor</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Company/Fund Name *</label>
              <input
                type="text"
                name="company"
                value={formData.company}
                onChange={handleChange}
                placeholder="Company or fund name"
              />
            </div>

            <div className="form-group">
              <label>{formData.type === 'investor' ? 'Invests in Stage' : 'Company Stage'} *</label>
              <input
                type="text"
                name="stage"
                value={formData.stage}
                onChange={handleChange}
                placeholder="e.g., Seed, Series A, Pre-seed"
              />
            </div>

            <div className="form-group">
              <label>Looking For *</label>
              <textarea
                name="lookingFor"
                value={formData.lookingFor}
                onChange={handleChange}
                placeholder="What are they looking for? (investors, partners, expertise, etc.)"
                rows="3"
              ></textarea>
            </div>

            {error && <div className="error-message">{error}</div>}

            <button type="submit" className="submit-btn">Add Attendee</button>
          </form>
        </div>

        <div className="attendees-section">
          <h2>Registered Attendees ({attendees.length})</h2>
          <div className="attendees-list">
            {attendees.map(attendee => (
              <div key={attendee.id} className="attendee-item">
                <span className="item-avatar">{attendee.avatar}</span>
                <div className="item-info">
                  <p className="item-name">{attendee.name}</p>
                  <p className="item-details">
                    {attendee.type === 'investor' ? '💰' : '🚀'} {attendee.company} • {attendee.stage}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminPanel
