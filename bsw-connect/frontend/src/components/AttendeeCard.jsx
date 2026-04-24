import './AttendeeCard.css'

function AttendeeCard({ attendee, currentUser, isInterested, onInterest }) {
  const isInvestor = attendee.type === 'investor'
  const isConnected = attendee.status === 'connected'

  return (
    <div className="attendee-card">
      <div className="card-header">
        <div className="avatar">{attendee.avatar}</div>
        <div className="header-info">
          <h3>{attendee.name}</h3>
          <p className={`role role-${attendee.type}`}>
            {isInvestor ? '💰 ' : '🚀 '}{isInvestor ? 'Investor' : 'Founder'}
          </p>
        </div>
        {isConnected && <span className="badge-connected">Connected</span>}
      </div>

      <div className="card-body">
        <div className="info-row">
          <span className="label">
            {isInvestor ? 'Fund / Company' : 'Company'}
          </span>
          <p className="value">{attendee.company}</p>
        </div>

        <div className="info-row">
          <span className="label">
            {isInvestor ? 'Invests in' : 'Stage'}
          </span>
          <p className="value">{attendee.stage}</p>
        </div>

        <div className="info-row">
          <span className="label">Looking for</span>
          <p className="value looking-for">{attendee.lookingFor}</p>
        </div>

        {attendee.status === 'available' && (
          <div className="status-badge available">
            Available to meet
          </div>
        )}
      </div>

      <div className="card-footer">
        <button
          className={`interest-button ${isInterested ? 'interested' : ''}`}
          onClick={onInterest}
          title={`${isInterested ? 'Remove interest' : 'Show interest'} in meeting ${attendee.name}`}
        >
          {isInterested ? '❤️ Interested' : '+ Add interest'}
        </button>
        <p className="bidirectional-hint">
          {currentUser.type === 'investor' ? '🚀→💰' : '💰→🚀'} They'll see your interest
        </p>
      </div>
    </div>
  )
}

export default AttendeeCard
