import { useState } from 'react';
import '../styles/AdminPassword.css';

export default function AdminPassword({ onAdminAccess }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const adminPassword = import.meta.env.VITE_ADMIN_PASSWORD;
    if (password === adminPassword) {
      setError('');
      onAdminAccess(true);
    } else {
      setError('Incorrect password. Try again.');
      setPassword('');
    }
  };

  return (
    <div className="admin-password-container">
      <div className="admin-password-box">
        <h1>Admin Access</h1>
        <p>Enter the admin password to continue</p>

        <form onSubmit={handleSubmit}>
          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError('');
            }}
            autoFocus
          />
          <button type="submit" className="submit-btn">
            Access Admin
          </button>
        </form>

        {error && <p className="error-message">{error}</p>}
      </div>
    </div>
  );
}
