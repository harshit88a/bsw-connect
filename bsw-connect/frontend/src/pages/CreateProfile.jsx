import { useState } from 'react'
import { db } from '../services/database'
import { saveUserProfile } from '../api'
import './CreateProfile.css'

function CreateProfile({ email, onProfileCreated, onBackToLogin }) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    avatar: '👨‍💼',
    type: 'founder',
    company: '',
    companyStage: '',
    lookingFor: [],
    customLooking: '',
    email: email,
    phoneNumber: '',
    bio: ''
  })

  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const companyStages = db.getCompanyStages()
  const lookingForTopics = db.getLookingForTopics()
  const avatarOptions = ['👨‍💼', '👩‍💼', '👨‍💻', '👩‍💻', '👨‍🔬', '👩‍🔬', '👨‍🏫', '👩‍🏫', '👨‍⚕️', '👩‍⚕️']

  const handlechange = (e) => {
    const { name, value } = e.target
    
    // For phone number, only allow digits
    if (name === 'phoneNumber') {
      const onlyDigits = value.replace(/\D/g, '')
      setFormData(prev => ({
        ...prev,
        [name]: onlyDigits
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }))
    }
    setError('')
  }

  const handleLookingForChange = (topic) => {
    setFormData(prev => ({
      ...prev,
      lookingFor: prev.lookingFor.includes(topic)
        ? prev.lookingFor.filter(t => t !== topic)
        : [...prev.lookingFor, topic]
    }))
  }

  const handleAddCustomLooking = () => {
    if (formData.customLooking.trim()) {
      setFormData(prev => ({
        ...prev,
        lookingFor: [...prev.lookingFor, formData.customLooking],
        customLooking: ''
      }))
    }
  }

  const handleRemoveCustomLooking = (item) => {
    setFormData(prev => ({
      ...prev,
      lookingFor: prev.lookingFor.filter(t => t !== item)
    }))
  }

  const handleClearForm = () => {
    if (window.confirm('Clear all entries and start fresh?')) {
      setFormData({
        firstName: '',
        lastName: '',
        avatar: '👨‍💼',
        type: 'founder',
        company: '',
        companyStage: '',
        lookingFor: [],
        customLooking: '',
        email: email,
        phoneNumber: '',
        bio: ''
      })
      setError('')
    }
  }

  const handleAddSecondContact = () => {
    if (!formData.phoneNumber.trim()) {
      setError('Please enter a phone number')
      return
    }

    const phone = formData.phoneNumber.replace(/\D/g, '')
    if (phone.length !== 10) {
      setError('Phone number must be 10 digits')
      return
    }

    // Phone is already in formData, just clear the error
    setError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    // Validation
    if (!formData.firstName.trim()) {
      setError('First name is required')
      return
    }
    if (!formData.lastName.trim()) {
      setError('Last name is required')
      return
    }
    if (!formData.company.trim()) {
      setError('Company name is required')
      return
    }
    if (!formData.companyStage) {
      setError('Company stage is required')
      return
    }
    if (formData.lookingFor.length === 0) {
      setError('Please select or add at least one item you are looking for')
      return
    }

    // Validate phone number if provided
    if (formData.phoneNumber.trim()) {
      if (formData.phoneNumber.length !== 10) {
        setError('Phone number must be exactly 10 digits')
        return
      }
      if (!/^\d+$/.test(formData.phoneNumber)) {
        setError('Phone number must contain only digits')
        return
      }
    }

    setIsLoading(true)

    // Build the user object for the session (not saved to localStorage)
    const newUser = {
      id: formData.email,
      firstName: formData.firstName,
      lastName: formData.lastName,
      avatar: formData.avatar,
      type: formData.type,
      company: formData.company,
      companyStage: formData.companyStage,
      bio: formData.bio || '',
      lookingFor: formData.lookingFor,
      email: formData.email,
      phoneNumber: formData.phoneNumber || '',
      interests: []
    }

    // Save to backend (Firestore)
    saveUserProfile({
      email: formData.email,
      firstName: formData.firstName,
      lastName: formData.lastName,
      company: formData.company,
      stage: formData.companyStage,
      role: formData.type,
      focus: '',
      looking: formData.lookingFor.join(', '),
      linkedin: '',
      bio: formData.bio || '',
      phoneNumber: formData.phoneNumber || '',
      avatar: formData.avatar || '👨‍💼'
    })
      .then(() => {
        onProfileCreated(newUser)
      })
      .catch(err => {
        console.error('❌ Could not save profile to backend:', err)
        setError('Failed to save profile. Please try again.')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  return (
    <div className="create-profile-container">
      <div className="create-profile-card">
        <div className="profile-header">
          <h1>Create Your Profile</h1>
          <p>Tell us about yourself</p>
        </div>

        <form onSubmit={handleSubmit} className="profile-form">
          {/* Name Fields */}
          <div className="form-row">
            <div className="form-group">
              <label>First Name *</label>
              <input
                type="text"
                name="firstName"
                value={formData.firstName}
                onChange={handlechange}
                placeholder="John"
                disabled={isLoading}
              />
            </div>
            <div className="form-group">
              <label>Last Name *</label>
              <input
                type="text"
                name="lastName"
                value={formData.lastName}
                onChange={handlechange}
                placeholder="Doe"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Avatar Selection */}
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

          {/* Type and Company */}
          <div className="form-row">
            <div className="form-group">
              <label>I am a *</label>
              <select name="type" value={formData.type} onChange={handlechange}>
                <option value="founder">Founder</option>
                <option value="investor">Investor</option>
              </select>
            </div>
            <div className="form-group">
              <label>{formData.type === 'investor' ? 'Fund/Company Name' : 'Company Name'} *</label>
              <input
                type="text"
                name="company"
                value={formData.company}
                onChange={handlechange}
                placeholder="Company name"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Company Stage */}
          <div className="form-group">
            <label>{formData.type === 'investor' ? 'Invest in Stage' : 'Company Stage'} *</label>
            <select name="companyStage" value={formData.companyStage} onChange={handlechange}>
              <option value="">Select a stage</option>
              {companyStages.map(stage => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </div>

          {/* Contact Information */}
          <div className="contact-section">
            <div className="form-group">
              <label>Email (provided)</label>
              <input
                type="text"
                value={formData.email}
                disabled
                className="readonly-input"
              />
            </div>

            <div className="form-group">
              <label>Phone Number (optional)</label>
              <input
                type="text"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handlechange}
                placeholder="5551234567"
                maxLength="10"
                inputMode="numeric"
                disabled={isLoading}
              />
              {formData.phoneNumber && (
                <p className="help-text">
                  {formData.phoneNumber.length === 10 ? '✓ Valid phone number' : `${10 - formData.phoneNumber.length} digits remaining`}
                </p>
              )}
            </div>
          </div>

          {/* Looking For */}
          <div className="form-group">
            <label>What are you looking for? * (Select at least one)</label>
            <div className="topics-grid">
              {lookingForTopics.map(topic => (
                <button
                  key={topic}
                  type="button"
                  className={`topic-tag ${formData.lookingFor.includes(topic) ? 'selected' : ''}`}
                  onClick={() => handleLookingForChange(topic)}
                >
                  {topic}
                </button>
              ))}
            </div>

            {/* Custom Looking For */}
            <div className="custom-looking-section">
              <p className="custom-label">Add custom interests or details:</p>
              <div className="custom-input-group">
                <input
                  type="text"
                  value={formData.customLooking}
                  onChange={(e) => setFormData(prev => ({ ...prev, customLooking: e.target.value }))}
                  placeholder="e.g., Enterprise clients, Angel investors, Patent licensing"
                  className="custom-looking-input"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddCustomLooking()
                    }
                  }}
                />
                <button
                  type="button"
                  className="add-custom-btn"
                  onClick={handleAddCustomLooking}
                  disabled={!formData.customLooking.trim()}
                >
                  +
                </button>
              </div>

              {formData.lookingFor.map(item => (
                lookingForTopics.includes(item) ? null : (
                  <div key={item} className="custom-tag">
                    <span>{item}</span>
                    <button
                      type="button"
                      className="remove-custom-btn"
                      onClick={() => handleRemoveCustomLooking(item)}
                    >
                      ×
                    </button>
                  </div>
                )
              ))}
            </div>
          </div>

          {/* Bio Section */}
          <div className="form-group">
            <label>Bio (optional)</label>
            <p className="bio-hint">Briefly describe what you're doing</p>
            <textarea
              name="bio"
              value={formData.bio}
              onChange={handlechange}
              placeholder="e.g., Building an AI startup focused on healthcare. Love connecting with investors and founders!"
              maxLength="200"
              rows="3"
              disabled={isLoading}
              className="bio-textarea"
            />
            <div className="char-count">{formData.bio.length}/200</div>
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="form-actions">
            <button type="submit" className="submit-btn" disabled={isLoading}>
              {isLoading ? 'Creating Profile...' : 'Create Profile'}
            </button>
            <button type="button" className="clear-form-btn" onClick={handleClearForm} disabled={isLoading}>
              Clear Form
            </button>
          </div>

          <button type="button" className="back-login-btn" onClick={onBackToLogin} disabled={isLoading}>
            ← Back to Login
          </button>
        </form>
      </div>
    </div>
  )
}

export default CreateProfile
