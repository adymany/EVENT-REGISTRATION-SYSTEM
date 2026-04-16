import React, { useState } from 'react';
import { Crown, Calendar, History, PlusSquare, LayoutDashboard, Settings as SettingsIcon, Cloud, CloudOff, RefreshCw } from 'lucide-react';
import { useBookings } from '../hooks/useBookings';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab }) => {
  const { isSynced, triggerSync } = useBookings();
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    await triggerSync();
    setSyncing(false);
  };

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      padding: 'calc(1rem + env(safe-area-inset-top)) 1rem 1rem 1rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
      background: 'var(--card-bg)',
      boxShadow: 'var(--shadow-md)',
      borderBottom: '1px solid var(--border-color)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Crown size={32} color="var(--accent-color)" />
          <h1 style={{ margin: 0, fontSize: '1.4rem' }}>KGN BAGI</h1>
        </div>
        
        <button 
          onClick={handleSync}
          disabled={syncing}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 0.8rem',
            borderRadius: '99px',
            border: 'none',
            background: isSynced ? 'rgba(5, 150, 105, 0.1)' : 'rgba(192, 158, 62, 0.1)',
            color: isSynced ? 'var(--success-color)' : 'var(--accent-color)',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: 800
          }}
        >
          {syncing ? (
            <RefreshCw size={18} className="animate-spin" />
          ) : isSynced ? (
            <Cloud size={18} />
          ) : (
            <CloudOff size={18} />
          )}
          <span>{syncing ? 'Syncing...' : isSynced ? 'Cloud Synced' : 'Sync Now'}</span>
        </button>
      </div>
      
      <nav style={{ 
        display: 'flex', 
        justifyContent: 'space-around', 
        padding: '0.5rem',
        background: 'var(--bg-color)',
        borderRadius: '12px',
        border: '1px solid var(--border-color)'
      }}>
        <NavButton 
          icon={<LayoutDashboard size={20} />} 
          label="Home" 
          active={activeTab === 'home'} 
          onClick={() => setActiveTab('home')} 
        />
        <NavButton 
          icon={<Calendar size={20} />} 
          label="Calendar" 
          active={activeTab === 'calendar'} 
          onClick={() => setActiveTab('calendar')} 
        />
        <NavButton 
          icon={<PlusSquare size={20} />} 
          label="Book" 
          active={activeTab === 'book'} 
          onClick={() => setActiveTab('book')} 
        />
        <NavButton 
          icon={<History size={20} />} 
          label="History" 
          active={activeTab === 'history'} 
          onClick={() => setActiveTab('history')} 
        />
        <NavButton 
          icon={<SettingsIcon size={20} />} 
          label="Settings" 
          active={activeTab === 'settings'} 
          onClick={() => setActiveTab('settings')} 
        />
      </nav>
    </header>
  );
};

const NavButton = ({ icon, label, active, onClick }: any) => (
  <button 
    onClick={onClick}
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '0.25rem',
      background: 'none',
      border: 'none',
      color: active ? 'var(--accent-color)' : 'var(--text-secondary)',
      cursor: 'pointer',
      transition: 'color 0.3s ease',
      fontSize: '0.75rem',
      fontWeight: active ? '600' : '400'
    }}
  >
    {icon}
    <span>{label}</span>
  </button>
);
