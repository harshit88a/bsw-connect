import './FilterBar.css'

function FilterBar({ typeFilter, onTypeChange, connectedOnly, onConnectedChange }) {
  return (
    <div className="filter-bar">
      <div className="filter-group">
        <span className="filter-label">Show:</span>
        <div className="filter-buttons">
          <button
            className={`filter-button ${typeFilter === 'all' ? 'active' : ''}`}
            onClick={() => onTypeChange('all')}
          >
            All
          </button>
          <button
            className={`filter-button ${typeFilter === 'investor' ? 'active' : ''}`}
            onClick={() => onTypeChange('investor')}
          >
            💰 Investors
          </button>
          <button
            className={`filter-button ${typeFilter === 'founder' ? 'active' : ''}`}
            onClick={() => onTypeChange('founder')}
          >
            🚀 Founders
          </button>
        </div>
      </div>

      <div className="filter-group">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={connectedOnly}
            onChange={(e) => onConnectedChange(e.target.checked)}
          />
          <span>My interests</span>
        </label>
      </div>
    </div>
  )
}

export default FilterBar
