import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { BookingForm } from './components/BookingForm';
import { CalendarView } from './components/CalendarView';
import { History } from './components/History';
import { Settings } from './components/Settings';
import { Login } from './components/Login';
import { useAuth } from './contexts/AuthContext';
import { useBookings } from './hooks/useBookings';
import { Crown, Wifi, WifiOff, Cloud, CloudOff } from 'lucide-react';
import { BackgroundTask } from '@capawesome/capacitor-background-task';

import { App as CapacitorApp } from '@capacitor/app';

function App() {
  const { user, loading } = useAuth();
  const { 
    bookings, 
    isSynced, 
    isOnline, 
    updateStatus, 
    deleteBooking,
    getTodayBookings,
    getNextBooking
  } = useBookings();
  
  const [activeTab, setActiveTab] = useState('home');
  const [prefillDate, setPrefillDate] = useState<string | null>(null);
  const [editingBooking, setEditingBooking] = useState<any | null>(null);
  const [showSyncBanner, setShowSyncBanner] = useState(false);

  // Background Task Registration
  useEffect(() => {
    const listener = CapacitorApp.addListener('appStateChange', async ({ isActive }: { isActive: boolean }) => {
      if (isActive) {
        return; // We only care when app goes to background
      }
      
      // Request 30s from OS to finish Firestore sync
      const taskId = await BackgroundTask.beforeExit(async () => {
        // This callback is called if the OS decides to kill the app before we finish manually
        console.log('OS force killed background task:', taskId);
        BackgroundTask.finish({ taskId });
      });
      
      console.log('Background task started for Firestore sync:', taskId);
      
      // Wait 25s (grace period) then finish manually
      setTimeout(() => {
        BackgroundTask.finish({ taskId });
        console.log('Background task finished:', taskId);
      }, 25000);
    });

    return () => {
      listener.then((v: any) => v.remove());
    };
  }, []);

  // Show banner when offline or unsynced  
  useEffect(() => {
    if (!isOnline || !isSynced) {
      setShowSyncBanner(true);
    } else {
      const timer = setTimeout(() => setShowSyncBanner(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, isSynced]);

  const handleBookingRedirect = (date?: string) => {
    setEditingBooking(null);
    setPrefillDate(date || null);
    setActiveTab('book');
  };

  const handleEditBooking = (booking: any) => {
    setEditingBooking(booking);
    setActiveTab('book');
  };

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Crown size={48} className="animate-pulse" color="var(--accent-color)" />
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const renderView = () => {
    switch (activeTab) {
      case 'home':
        return (
          <Dashboard 
            bookings={bookings}
            onEditBooking={handleEditBooking} 
            onAddNew={() => handleBookingRedirect()} 
            onUpdateStatus={updateStatus}
            onDelete={deleteBooking}
            getTodayBookings={getTodayBookings}
            getNextBooking={getNextBooking}
          />
        );
      case 'book':
        return <BookingForm 
          initialDate={prefillDate || undefined} 
          editBooking={editingBooking}
          onSuccess={() => {
            setPrefillDate(null);
            setEditingBooking(null);
            setActiveTab('home');
          }} 
          onCancel={() => {
            setPrefillDate(null);
            setEditingBooking(null);
            setActiveTab('home');
          }}
        />;
      case 'calendar':
        return (
          <CalendarView 
            bookings={bookings} 
            onAddBooking={handleBookingRedirect} 
            onUpdateStatus={updateStatus}
            onDelete={deleteBooking}
          />
        );
      case 'history':
        return (
          <History 
            bookings={bookings}
            onEditBooking={handleEditBooking} 
            onUpdateStatus={updateStatus}
            onDelete={deleteBooking}
          />
        );
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard 
          bookings={bookings}
          onEditBooking={handleEditBooking} 
          onAddNew={() => handleBookingRedirect()} 
          onUpdateStatus={updateStatus}
          onDelete={deleteBooking}
          getTodayBookings={getTodayBookings}
          getNextBooking={getNextBooking}
        />;
    }
  };

  return (
    <div className="app-container">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />
      
      {/* ── Sync/Offline Status Banner ── */}
      {showSyncBanner && (
        <div style={{
          padding: '0.5rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          fontSize: '0.8rem',
          fontWeight: 700,
          transition: 'all 0.3s ease',
          ...(
            !isOnline 
              ? { background: '#fef3c7', color: '#92400e' }  // amber = offline
              : !isSynced 
                ? { background: '#dbeafe', color: '#1e40af' } // blue = syncing
                : { background: '#dcfce7', color: '#166534' } // green = synced
          )
        }}>
          {!isOnline ? (
            <>
              <WifiOff size={14} /> Offline Mode — bookings saved locally, will sync when back online
            </>
          ) : !isSynced ? (
            <>
              <Cloud size={14} className="animate-pulse" /> Syncing pending changes...
            </>
          ) : (
            <>
              <Wifi size={14} /> All data synced ✓
            </>
          )}
        </div>
      )}

      <main style={{ flex: 1, paddingBottom: '2rem' }}>
        {renderView()}
      </main>
      
      <footer style={{ 
        padding: '2rem', 
        textAlign: 'center', 
        borderTop: 'var(--gold-border)',
        marginTop: 'auto',
        color: 'var(--text-secondary)',
        fontSize: '0.8rem'
      }}>
        <p>&copy; 2026 KGN Bagi Services. Professional Horse-Cart Rentals.</p>
        <p style={{ marginTop: '0.5rem', opacity: 0.7, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
          {isOnline ? <Cloud size={12} /> : <CloudOff size={12} />}
          {isOnline ? 'Cloud Sync Active' : 'Offline Mode'}
        </p>
      </footer>
    </div>
  );
}

export default App;
