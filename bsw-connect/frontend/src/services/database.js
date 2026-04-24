// Simulated NoSQL database (JSON format)
// In production, this would be stored in GCP Firestore or similar

const defaultData = {
  users: [],
  settings: {
    networkingEnabled: false,
    companyStages: [
      'Early stage',
      'Seed',
      'Pre-seed',
      'Established'
    ],
    lookingForTopics: [
      'Funding',
      'Technical co-founder',
      'Go-to-market expertise',
      'Product feedback',
      'Partnership opportunities',
      'Mentorship',
      'Early customer',
      'Angel investors',
      'Series A funding'
    ]
  }
}

class Database {
  constructor() {
    this.data = this.loadFromStorage() || defaultData
  }

  loadFromStorage() {
    try {
      const stored = localStorage.getItem('bsw_database')
      return stored ? JSON.parse(stored) : null
    } catch (e) {
      return null
    }
  }

  saveToStorage() {
    localStorage.setItem('bsw_database', JSON.stringify(this.data))
  }

  // User operations
  findUserByEmail(email) {
    return this.data.users.filter(user => user.email === email)
  }

  findUserByContact(contact) {
    // Contact can be email or phone (for backward compatibility)
    return this.data.users.filter(user => 
      user.email === contact || user.phoneNumber === contact
    )
  }

  getUserById(id) {
    return this.data.users.find(user => user.id === id)
  }

  // Check if two users have mutual interest (matching)
  isMutualMatch(userId1, userId2) {
    const user1 = this.getUserById(userId1)
    const user2 = this.getUserById(userId2)
    
    if (!user1 || !user2) return false
    
    const user1Interests = user1.interests || []
    const user2Interests = user2.interests || []
    
    return user1Interests.includes(userId2) && user2Interests.includes(userId1)
  }

  createUser(userData) {
    const newUser = {
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      ...userData
    }
    this.data.users.push(newUser)
    this.saveToStorage()
    return newUser
  }

  updateUser(id, updates) {
    const userIndex = this.data.users.findIndex(u => u.id === id)
    if (userIndex === -1) return null
    
    this.data.users[userIndex] = {
      ...this.data.users[userIndex],
      ...updates,
      updatedAt: new Date().toISOString()
    }
    this.saveToStorage()
    return this.data.users[userIndex]
  }

  deleteUser(id) {
    this.data.users = this.data.users.filter(u => u.id !== id)
    this.saveToStorage()
  }

  getAllUsers() {
    return this.data.users
  }

  // Settings operations
  toggleNetworkingMode() {
    this.data.settings.networkingEnabled = !this.data.settings.networkingEnabled
    this.saveToStorage()
    return this.data.settings.networkingEnabled
  }

  isNetworkingEnabled() {
    return this.data.settings.networkingEnabled
  }

  getCompanyStages() {
    return this.data.settings.companyStages
  }

  addCompanyStage(stage) {
    if (!this.data.settings.companyStages.includes(stage)) {
      this.data.settings.companyStages.push(stage)
      this.saveToStorage()
    }
  }

  removeCompanyStage(stage) {
    this.data.settings.companyStages = this.data.settings.companyStages.filter(s => s !== stage)
    this.saveToStorage()
  }

  getLookingForTopics() {
    return this.data.settings.lookingForTopics
  }

  addLookingForTopic(topic) {
    if (!this.data.settings.lookingForTopics.includes(topic)) {
      this.data.settings.lookingForTopics.push(topic)
      this.saveToStorage()
    }
  }

  removeLookingForTopic(topic) {
    this.data.settings.lookingForTopics = this.data.settings.lookingForTopics.filter(t => t !== topic)
    this.saveToStorage()
  }

  // Interest operations
  addInterest(userId, targetUserId) {
    const user = this.getUserById(userId)
    if (!user.interests) {
      user.interests = []
    }
    if (!user.interests.includes(targetUserId)) {
      user.interests.push(targetUserId)
      this.updateUser(userId, { interests: user.interests })
    }
  }

  removeInterest(userId, targetUserId) {
    const user = this.getUserById(userId)
    if (user.interests) {
      user.interests = user.interests.filter(id => id !== targetUserId)
      this.updateUser(userId, { interests: user.interests })
    }
  }

  getUserInterests(userId) {
    const user = this.getUserById(userId)
    return user?.interests || []
  }
}

export const db = new Database()
