import { useState, useEffect } from 'react'
import { db } from '../services/database'
import { getAllUserProfiles, deleteUserProfile, getNetworkingStatus, setNetworkingStatus } from '../api'
import './AdminDashboard.css'

const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD

function AdminDashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState('users')
  const [users, setUsers] = useState([])
  const [networkingEnabled, setNetworkingEnabled] = useState(false)
  const [companyStages, setCompanyStages] = useState([])
  const [lookingForTopics, setLookingForTopics] = useState([])
  const [newStage, setNewStage] = useState('')
  const [newTopic, setNewTopic] = useState('')
  const [editingUser, setEditingUser] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [searchQuery, setSearchQuery] = useState('')
  const [networkingLoading, setNetworkingLoading] = useState(false)
  const [userFilter, setUserFilter] = useState('all')

  useEffect(() => {
    loadData()

    // Auto-refresh users every 20 seconds so new registrations appear without manual refresh
    const refreshInterval = setInterval(loadData, 20000)
    return () => clearInterval(refreshInterval)
  }, [])

  const loadData = () => {
    getAllUserProfiles()
      .then(response => {
        setUsers(response.users || [])
      })
      .catch(() => {
        setUsers([])
      })

    getNetworkingStatus()
      .then(res => setNetworkingEnabled(res.networkingEnabled))
      .catch(() => {})

    setCompanyStages(db.getCompanyStages())
    setLookingForTopics(db.getLookingForTopics())
  }

  const toggleNetworking = () => {
    const action = networkingEnabled ? 'disable' : 'enable'
    if (window.confirm(`Are you sure you want to ${action} networking?`)) {
      setNetworkingLoading(true)
      setNetworkingStatus(!networkingEnabled, ADMIN_PASSWORD)
        .then(res => {
          setNetworkingEnabled(res.networkingEnabled)
        })
        .catch(err => {
          alert(`Failed to toggle networking: ${err.message}`)
        })
        .finally(() => setNetworkingLoading(false))
    }
  }

  const startEditingUser = (user) => {
    setEditingUser(user.id || user.email)
    setEditForm({
      firstName: user.firstName,
      lastName: user.lastName,
      company: user.company,
      companyStage: user.companyStage || user.stage,
      type: user.type || user.role
    })
  }

  const saveUserEdits = () => {
    setEditingUser(null)
    loadData()
  }

  const deleteUser = (userId) => {
    if (window.confirm('Are you sure you want to delete this profile?')) {
      deleteUserProfile(userId)
        .catch(() => {})
        .finally(() => loadData())
    }
  }

  const addCompanyStage = () => {
    if (newStage.trim()) {
      db.addCompanyStage(newStage)
      setNewStage('')
      loadData()
    }
  }

  const removeCompanyStage = (stage) => {
    db.removeCompanyStage(stage)
    loadData()
  }

  const addLookingForTopic = () => {
    if (newTopic.trim()) {
      db.addLookingForTopic(newTopic)
      setNewTopic('')
      loadData()
    }
  }

  const removeLookingForTopic = (topic) => {
    db.removeLookingForTopic(topic)
    loadData()
  }

  const getUserRole = (user) => (user.role || user.type || '').toLowerCase()

  const getFilteredUsers = () => {
    let filtered = users
    if (userFilter !== 'all') {
      filtered = filtered.filter(u => getUserRole(u) === userFilter)
    }
    if (!searchQuery.trim()) return filtered
    const q = searchQuery.toLowerCase()
    return filtered.filter(user =>
      user.firstName?.toLowerCase().includes(q) ||
      user.lastName?.toLowerCase().includes(q) ||
      user.phoneNumber?.includes(searchQuery) ||
      user.email?.toLowerCase().includes(q)
    )
  }

  const exportToCSV = () => {
    if (users.length === 0) {
      alert('No users to export')
      return
    }

    const headers = ['First Name', 'Last Name', 'Email', 'Phone Number', 'Type', 'Company', 'Company Stage', 'Looking For']

    const rows = users.map(user => [
      user.firstName || '',
      user.lastName || '',
      user.email || '',
      user.phoneNumber || '',
      getUserRole(user) === 'investor' ? 'Investor' : 'Founder',
      user.company || '',
      user.companyStage || user.stage || '',
      user.looking || (user.lookingFor || []).join('; '),
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row =>
        row.map(cell => {
          const escaped = String(cell).replace(/"/g, '""')
          if (escaped.includes(',') || escaped.includes('"') || escaped.includes('\n')) {
            return `"${escaped}"`
          }
          return escaped
        }).join(',')
      )
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `buffalo-startup-week-contacts-${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="admin-dashboard">
      {/* Header */}
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <div className="header-buttons">
          <button className="export-btn" onClick={exportToCSV} title="Download all contacts as CSV">
            📥 Export CSV
          </button>
          <button className="logout-btn" onClick={onLogout}>Logout</button>
        </div>
      </div>

      {/* Networking Toggle */}
      <div className="networking-toggle">
        <div className="toggle-info">
          <h3>Networking Mode</h3>
          <p>{networkingEnabled ? 'Enabled - Attendees can see each other' : 'Disabled - Attendees cannot network yet'}</p>
        </div>
        <button
          className={`toggle-btn ${networkingEnabled ? 'enabled' : 'disabled'}`}
          onClick={toggleNetworking}
          disabled={networkingLoading}
        >
          {networkingLoading ? '...' : networkingEnabled ? 'Disable' : 'Enable'}
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="admin-tabs">
        <button className={`tab ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>
          Users ({users.length})
        </button>
        <button className={`tab ${activeTab === 'stages' ? 'active' : ''}`} onClick={() => setActiveTab('stages')}>
          Company Stages
        </button>
        <button className={`tab ${activeTab === 'topics' ? 'active' : ''}`} onClick={() => setActiveTab('topics')}>
          Looking For Topics
        </button>
      </div>

      {/* Tab Content */}
      <div className="admin-content">
        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="users-section">
            <div className="filter-tabs">
              <button className={`tab ${userFilter === 'all' ? 'active' : ''}`} onClick={() => setUserFilter('all')}>
                All ({users.length})
              </button>
              <button className={`tab ${userFilter === 'investor' ? 'active' : ''}`} onClick={() => setUserFilter('investor')}>
                💰 Investors ({users.filter(u => getUserRole(u) === 'investor').length})
              </button>
              <button className={`tab ${userFilter === 'founder' ? 'active' : ''}`} onClick={() => setUserFilter('founder')}>
                🚀 Founders ({users.filter(u => getUserRole(u) === 'founder').length})
              </button>
            </div>
            <div className="search-bar">
              <input
                type="text"
                placeholder="Search by name, email, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
              />
            </div>
            <div className="users-list">
              {getFilteredUsers().length === 0 ? (
                <p className="empty-message">{searchQuery ? 'No users found' : 'No users registered yet'}</p>
              ) : (
                getFilteredUsers().map(user => {
                  const userId = user.id || user.email
                  return (
                    <div key={userId} className="user-card">
                      {editingUser === userId ? (
                        <div className="edit-form">
                          <div className="edit-row">
                            <input
                              type="text"
                              value={editForm.firstName}
                              onChange={(e) => setEditForm(prev => ({ ...prev, firstName: e.target.value }))}
                              placeholder="First Name"
                            />
                            <input
                              type="text"
                              value={editForm.lastName}
                              onChange={(e) => setEditForm(prev => ({ ...prev, lastName: e.target.value }))}
                              placeholder="Last Name"
                            />
                          </div>
                          <div className="edit-row">
                            <select value={editForm.type} onChange={(e) => setEditForm(prev => ({ ...prev, type: e.target.value }))}>
                              <option value="founder">Founder</option>
                              <option value="investor">Investor</option>
                            </select>
                            <input
                              type="text"
                              value={editForm.company}
                              onChange={(e) => setEditForm(prev => ({ ...prev, company: e.target.value }))}
                              placeholder="Company"
                            />
                          </div>
                          <div className="edit-row">
                            <select value={editForm.companyStage} onChange={(e) => setEditForm(prev => ({ ...prev, companyStage: e.target.value }))}>
                              <option value="">Select stage</option>
                              {companyStages.map(stage => (
                                <option key={stage} value={stage}>{stage}</option>
                              ))}
                            </select>
                          </div>
                          <div className="edit-actions">
                            <button className="save-btn" onClick={saveUserEdits}>Save</button>
                            <button className="cancel-btn" onClick={() => setEditingUser(null)}>Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="user-details">
                            <span className="user-avatar">{user.avatar || (getUserRole(user) === 'investor' ? '💰' : '🚀')}</span>
                            <div className="user-info">
                              <h4>{user.firstName} {user.lastName}</h4>
                              <p className="user-type">{getUserRole(user) === 'investor' ? 'Investor' : 'Founder'}</p>
                              <p className="user-company">{user.company} • {user.companyStage || user.stage}</p>
                              <p className="user-contact">
                                {user.email && <span>{user.email}</span>}
                                {user.phoneNumber && <span> · {user.phoneNumber}</span>}
                              </p>
                            </div>
                          </div>
                          <div className="user-actions">
                            <button className="edit-btn" onClick={() => startEditingUser(user)}>Edit</button>
                            <button className="delete-btn" onClick={() => deleteUser(user.email || userId)}>Delete</button>
                          </div>
                        </>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )}

        {/* Company Stages Tab */}
        {activeTab === 'stages' && (
          <div className="stages-section">
            <div className="add-stage">
              <h3>Add Company Stage</h3>
              <div className="add-form">
                <input
                  type="text"
                  value={newStage}
                  onChange={(e) => setNewStage(e.target.value)}
                  placeholder="e.g., Scaling, Growth Stage"
                  onKeyPress={(e) => e.key === 'Enter' && addCompanyStage()}
                />
                <button onClick={addCompanyStage}>Add</button>
              </div>
            </div>
            <div className="stages-list">
              <h3>Current Stages</h3>
              {companyStages.map(stage => (
                <div key={stage} className="stage-item">
                  <span>{stage}</span>
                  <button onClick={() => removeCompanyStage(stage)}>Remove</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Looking For Topics Tab */}
        {activeTab === 'topics' && (
          <div className="topics-section">
            <div className="add-topic">
              <h3>Add Looking For Topic</h3>
              <div className="add-form">
                <input
                  type="text"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="e.g., Beta Testing, Strategic Partnership"
                  onKeyPress={(e) => e.key === 'Enter' && addLookingForTopic()}
                />
                <button onClick={addLookingForTopic}>Add</button>
              </div>
            </div>
            <div className="topics-list">
              <h3>Current Topics</h3>
              {lookingForTopics.map(topic => (
                <div key={topic} className="topic-item">
                  <span>{topic}</span>
                  <button onClick={() => removeLookingForTopic(topic)}>Remove</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminDashboard
