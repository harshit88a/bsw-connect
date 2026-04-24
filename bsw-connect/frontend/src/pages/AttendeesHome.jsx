import { useState, useEffect, useCallback } from 'react'
import { db } from '../services/database'
import {
  getAllUserProfiles,
  getNetworkingStatus,
  expressInterest,
  removeInterest,
  getInterests,
  getMatches,
  updateUserProfile,
} from '../api'
import './AttendeesHome.css'

function AttendeesHome({ user, onLogout }) {
  const [attendees, setAttendees] = useState([])
  const [filter, setFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [networkingEnabled, setNetworkingEnabled] = useState(false)
  const [interests, setInterests] = useState([])
  const [matches, setMatches] = useState([])
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [editingProfile, setEditingProfile] = useState(false)
  const [profileFormData, setProfileFormData] = useState({
    companyStage: user.companyStage,
    lookingFor: user.lookingFor || [],
    customLooking: '',
    bio: user.bio || ''
  })
  const [animatedStats, setAnimatedStats] = useState({ investors: 0, founders: 0 })
  const [revealedContacts, setRevealedContacts] = useState(new Set())
  const [newlyMatchedIds, setNewlyMatchedIds] = useState(new Set())

  const loadAttendees = useCallback(() => {
    getAllUserProfiles()
      .then(response => {
        const backendUsers = (response.users || []).filter(u => u.email !== user.email)
        const normalized = backendUsers.map(u => ({
          id: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          email: u.email,
          phoneNumber: u.phoneNumber || '',
          company: u.company,
          companyStage: u.stage,
          type: u.role,
          lookingFor: u.looking ? u.looking.split(', ') : [],
          avatar: u.avatar || '👨‍💼',
          bio: u.bio || '',
        }))
        setAttendees(normalized)
      })
      .catch(err => {
        console.error('Failed to load attendees:', err)
      })
  }, [user.email])

  const loadInterestsAndMatches = useCallback(() => {
    getInterests(user.id)
      .then(res => setInterests(res.interested_in || []))
      .catch(() => {})

    getMatches(user.id)
      .then(res => {
        const matchedIds = (res.matches || []).flatMap(m =>
          m.attendee_ids.filter(id => id !== user.id)
        )
        setMatches(matchedIds)
      })
      .catch(() => {})
  }, [user.id])

  useEffect(() => {
    getNetworkingStatus()
      .then(res => setNetworkingEnabled(res.networkingEnabled))
      .catch(() => {})

    loadAttendees()
    loadInterestsAndMatches()

    // Poll networking status every 10 seconds to detect admin changes
    const networkingInterval = setInterval(() => {
      getNetworkingStatus()
        .then(res => setNetworkingEnabled(res.networkingEnabled))
        .catch(() => {})
    }, 10000)

    // Poll matches every 15 seconds to detect new mutual matches
    const matchesInterval = setInterval(() => {
      loadInterestsAndMatches()
    }, 15000)

    return () => {
      clearInterval(networkingInterval)
      clearInterval(matchesInterval)
    }
  }, [loadAttendees, loadInterestsAndMatches])

  // Reload attendees when networking becomes enabled
  useEffect(() => {
    if (networkingEnabled) {
      loadAttendees()
    }
  }, [networkingEnabled, loadAttendees])

  // Animate stats on mount
  useEffect(() => {
    const stats = {
      investors: attendees.filter(a => a.type === 'investor').length,
      founders: attendees.filter(a => a.type === 'founder').length
    }

    if (stats.investors > 0 || stats.founders > 0) {
      let investorCount = 0
      let founderCount = 0
      const interval = setInterval(() => {
        investorCount++
        founderCount++
        if (investorCount <= stats.investors) {
          setAnimatedStats(prev => ({ ...prev, investors: investorCount }))
        }
        if (founderCount <= stats.founders) {
          setAnimatedStats(prev => ({ ...prev, founders: founderCount }))
        }
        if (investorCount >= stats.investors && founderCount >= stats.founders) {
          clearInterval(interval)
        }
      }, 30)
      return () => clearInterval(interval)
    }
  }, [attendees])

  const getFilteredAttendees = () => {
    let filtered = attendees

    if (filter === 'matches') {
      filtered = filtered.filter(a => matches.includes(a.id))
    } else if (filter !== 'all') {
      filtered = filtered.filter(a => a.type === filter)
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      filtered = filtered.filter(a =>
        a.firstName.toLowerCase().includes(q) ||
        a.lastName.toLowerCase().includes(q) ||
        a.company.toLowerCase().includes(q)
      )
    }

    return filtered
  }

  const handleInterest = (attendeeId) => {
    if (interests.includes(attendeeId)) {
      removeInterest(user.id, attendeeId)
        .then(() => setInterests(prev => prev.filter(id => id !== attendeeId)))
        .catch(err => console.error('Failed to remove interest:', err))
    } else {
      expressInterest(user.id, attendeeId)
        .then(res => {
          setInterests(prev => [...prev, attendeeId])
          if (res.mutual) {
            setMatches(prev => [...prev, attendeeId])
            setNewlyMatchedIds(prev => new Set([...prev, attendeeId]))
          }
        })
        .catch(err => console.error('Failed to express interest:', err))
    }
  }

  const handleUnmatch = (attendee) => {
    if (!window.confirm(`Remove match with ${attendee.firstName} ${attendee.lastName}?\n\nNote: A match email has already been sent to both of you. Do you still want to remove this match?`)) return
    removeInterest(user.id, attendee.id)
      .then(() => {
        setInterests(prev => prev.filter(id => id !== attendee.id))
        setMatches(prev => prev.filter(id => id !== attendee.id))
        setRevealedContacts(prev => { const next = new Set(prev); next.delete(attendee.id); return next })
        setNewlyMatchedIds(prev => { const next = new Set(prev); next.delete(attendee.id); return next })
      })
      .catch(err => console.error('Failed to remove match:', err))
  }

  const handleSaveProfileEdits = () => {
    const updates = {
      stage: profileFormData.companyStage,
      looking: profileFormData.lookingFor.join(', '),
      bio: profileFormData.bio
    }
    updateUserProfile(user.email, updates).catch(() => {})
    setEditingProfile(false)
    setShowProfileModal(false)
  }

  const handleAddCustomLooking = () => {
    if (profileFormData.customLooking.trim()) {
      setProfileFormData(prev => ({
        ...prev,
        lookingFor: [...prev.lookingFor, prev.customLooking],
        customLooking: ''
      }))
    }
  }

  const handleRemoveCustomLooking = (item) => {
    setProfileFormData(prev => ({
      ...prev,
      lookingFor: prev.lookingFor.filter(t => t !== item)
    }))
  }

  const isMutualMatch = (attendeeId) => matches.includes(attendeeId)

  const stats = {
    investors: animatedStats.investors,
    founders: animatedStats.founders
  }

  const filteredAttendees = getFilteredAttendees()

  return (
    <div className="attendees-container">
      {/* Header */}
      <div className="attendees-header">
        <div className="header-top">
          <h1>Welcome, {user.firstName}!</h1>
          <div className="header-buttons">
            <button className="profile-btn" onClick={() => setShowProfileModal(true)}>👤 Profile</button>
            <button className="logout-btn" onClick={onLogout}>Logout</button>
          </div>
        </div>

        {networkingEnabled ? (
          <p className="networking-info">Networking is enabled. Browse and connect!</p>
        ) : (
          <p className="networking-info pending">Networking not yet enabled. Check back on event day.</p>
        )}
      </div>

      {/* Stats */}
      <div className="stats-bar">
        <div className="stat">
          <span className="stat-label">Investors</span>
          <span className="stat-value">{stats.investors}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Founders</span>
          <span className="stat-value">{stats.founders}</span>
        </div>
        {networkingEnabled && (
          <div className="stat">
            <span className="stat-label">My Interests</span>
            <span className="stat-value">{interests.length}</span>
          </div>
        )}
      </div>

      {/* Search and Filters */}
      {networkingEnabled && (
        <>
          <div className="search-bar">
            <input
              type="text"
              placeholder="Search by name or company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="filter-tabs">
            <button className={`tab ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All</button>
            <button className={`tab ${filter === 'investor' ? 'active' : ''}`} onClick={() => setFilter('investor')}>Investors</button>
            <button className={`tab ${filter === 'founder' ? 'active' : ''}`} onClick={() => setFilter('founder')}>Founders</button>
            {matches.length > 0 && (
              <button className={`tab match-tab ${filter === 'matches' ? 'active' : ''}`} onClick={() => setFilter('matches')}>
                🎉 Matches ({matches.length})
              </button>
            )}
          </div>
        </>
      )}

      {/* Attendees List */}
      <div className="attendees-list">
        {!networkingEnabled ? (
          <div className="no-networking">
            <p>Networking will be enabled on the day of the event.</p>
            <p className="subtext">Check back soon to see other attendees and connect!</p>
          </div>
        ) : filteredAttendees.length === 0 ? (
          <div className="no-results">
            <p>No attendees found</p>
          </div>
        ) : (
          <div className="attendees-grid">
            {filteredAttendees.map(attendee => {
              const isMatched = isMutualMatch(attendee.id)
              return (
                <div key={attendee.id} className="attendee-card">
                  <div className="card-header">
                    <span className="avatar-large">{attendee.avatar}</span>
                    <div className="card-type-badge">
                      {attendee.type === 'investor' ? '💰' : '🚀'}
                    </div>
                  </div>

                  <div className="card-body">
                    <h4 className="card-name">{attendee.firstName} {attendee.lastName}</h4>
                    <p className="card-role">{attendee.type === 'investor' ? 'Investor' : 'Founder'}</p>

                    <div className="card-info">
                      <p className="card-company">{attendee.company}</p>
                      <p className="card-stage">{attendee.companyStage}</p>
                      <p className="card-looking-for">{attendee.lookingFor.join(', ')}</p>
                    </div>

                    {isMatched ? (
                      revealedContacts.has(attendee.id) ? (
                        <div className="card-contact-matched">
                          {attendee.email && <p className="contact-line">📧 {attendee.email}</p>}
                          {attendee.phoneNumber && <p className="contact-line">📱 {attendee.phoneNumber}</p>}
                        </div>
                      ) : (
                        <div className={`card-match-reveal ${newlyMatchedIds.has(attendee.id) ? 'newly-matched' : ''}`}>
                          <p className="match-label">🎉 It&apos;s a Match!</p>
                          <button
                            className="reveal-contacts-btn"
                            onClick={() => setRevealedContacts(prev => new Set([...prev, attendee.id]))}
                          >
                            View Contact Details
                          </button>
                        </div>
                      )
                    ) : (
                      <p className="card-contact-hidden">💌 Contact after match</p>
                    )}
                  </div>

                  <div className="card-footer">
                    {networkingEnabled && (
                      isMatched ? (
                        <button
                          className="card-interest-btn remove-match-btn"
                          onClick={() => handleUnmatch(attendee)}
                        >
                          ✕ Remove Match
                        </button>
                      ) : (
                        <button
                          className={`card-interest-btn ${interests.includes(attendee.id) ? 'interested' : ''}`}
                          onClick={() => handleInterest(attendee.id)}
                        >
                          {interests.includes(attendee.id) ? '✓ Interested' : '+ Add'}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Profile Modal */}
      {showProfileModal && (
        <div className="modal-overlay" onClick={() => { setShowProfileModal(false); setEditingProfile(false) }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>My Profile</h2>
              <button className="modal-close" onClick={() => { setShowProfileModal(false); setEditingProfile(false) }}>×</button>
            </div>

            {!editingProfile ? (
              <div className="profile-view">
                <div className="profile-section">
                  <p className="profile-label">Name (cannot edit)</p>
                  <p className="profile-value">{user.firstName} {user.lastName}</p>
                </div>
                <div className="profile-section">
                  <p className="profile-label">Contact (cannot edit)</p>
                  <p className="profile-value">
                    {user.email && <div>{user.email}</div>}
                    {user.phoneNumber && <div>{user.phoneNumber}</div>}
                  </p>
                </div>
                <div className="profile-section">
                  <p className="profile-label">Type</p>
                  <p className="profile-value">{user.type === 'investor' ? 'Investor' : 'Founder'}</p>
                </div>
                <div className="profile-section">
                  <p className="profile-label">Company</p>
                  <p className="profile-value">{user.company}</p>
                </div>
                <div className="profile-section">
                  <p className="profile-label">Company Stage</p>
                  <p className="profile-value">{user.companyStage}</p>
                </div>
                <div className="profile-section">
                  <p className="profile-label">Looking For</p>
                  <div className="looking-for-display">
                    {user.lookingFor.map(item => (
                      <span key={item} className="tag">{item}</span>
                    ))}
                  </div>
                </div>
                {user.bio && (
                  <div className="profile-section">
                    <p className="profile-label">Bio</p>
                    <p className="profile-value">{user.bio}</p>
                  </div>
                )}
                <button className="edit-profile-btn" onClick={() => setEditingProfile(true)}>
                  Edit Interests, Stage &amp; Bio
                </button>
              </div>
            ) : (
              <div className="profile-edit">
                <div className="form-group">
                  <label>Company Stage</label>
                  <select
                    value={profileFormData.companyStage}
                    onChange={(e) => setProfileFormData(prev => ({ ...prev, companyStage: e.target.value }))}
                  >
                    <option value="">Select a stage</option>
                    {db.getCompanyStages().map(stage => (
                      <option key={stage} value={stage}>{stage}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>What are you looking for?</label>
                  <div className="topics-grid">
                    {db.getLookingForTopics().map(topic => (
                      <button
                        key={topic}
                        type="button"
                        className={`topic-tag ${profileFormData.lookingFor.includes(topic) ? 'selected' : ''}`}
                        onClick={() => {
                          setProfileFormData(prev => ({
                            ...prev,
                            lookingFor: prev.lookingFor.includes(topic)
                              ? prev.lookingFor.filter(t => t !== topic)
                              : [...prev.lookingFor, topic]
                          }))
                        }}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>

                  <div className="custom-looking-section">
                    <p className="custom-label">Add custom interests:</p>
                    <div className="custom-input-group">
                      <input
                        type="text"
                        value={profileFormData.customLooking}
                        onChange={(e) => setProfileFormData(prev => ({ ...prev, customLooking: e.target.value }))}
                        placeholder="e.g., Enterprise clients, Angel investors"
                        className="custom-looking-input"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') { e.preventDefault(); handleAddCustomLooking() }
                        }}
                      />
                      <button
                        type="button"
                        className="add-custom-btn"
                        onClick={handleAddCustomLooking}
                        disabled={!profileFormData.customLooking.trim()}
                      >+</button>
                    </div>

                    {profileFormData.lookingFor.map(item => (
                      !db.getLookingForTopics().includes(item) ? (
                        <div key={item} className="custom-tag">
                          <span>{item}</span>
                          <button type="button" className="remove-custom-btn" onClick={() => handleRemoveCustomLooking(item)}>×</button>
                        </div>
                      ) : null
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label>Bio (optional)</label>
                  <p className="bio-hint">Briefly describe what you're doing</p>
                  <textarea
                    value={profileFormData.bio}
                    onChange={(e) => setProfileFormData(prev => ({ ...prev, bio: e.target.value }))}
                    placeholder="e.g., Building an AI startup focused on healthcare."
                    maxLength="200"
                    rows="3"
                    className="profile-bio-textarea"
                  />
                  <div className="char-count">{profileFormData.bio.length}/200</div>
                </div>

                <div className="modal-actions">
                  <button className="save-profile-btn" onClick={handleSaveProfileEdits}>Save Changes</button>
                  <button className="cancel-profile-btn" onClick={() => setEditingProfile(false)}>Cancel</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default AttendeesHome
