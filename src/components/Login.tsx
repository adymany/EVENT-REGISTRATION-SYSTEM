import React from 'react';
import { Crown, LogIn } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const Login: React.FC = () => {
  const { login } = useAuth();

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-color)',
      padding: '2rem',
      textAlign: 'center'
    }}>
      <div className="card-clean animate-fade-in" style={{
        maxWidth: '400px',
        width: '100%',
        padding: '3rem 2rem',
        border: '3px solid var(--accent-color)',
        boxShadow: 'var(--shadow-md)'
      }}>
        <Crown size={64} color="var(--accent-color)" style={{ marginBottom: '1.5rem' }} />
        <h1 style={{ fontSize: '2.2rem', marginBottom: '1rem' }}>KGN BAGI</h1>
        <p style={{ 
          color: 'var(--text-secondary)', 
          marginBottom: '2.5rem', 
          fontWeight: 700,
          lineHeight: 1.5 
        }}>
          Sign in with your Google account to keep your bookings safe and synced across all your devices.
        </p>
        
        <button 
          onClick={login} 
          className="btn-primary"
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}
        >
          <LogIn size={24} /> Sign In with Google
        </button>
        
        <p style={{ marginTop: '2rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          Sync is completely free and private to your account.
        </p>
      </div>
    </div>
  );
};
