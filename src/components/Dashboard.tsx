import React from 'react';
import type { Booking } from '../types/booking';
import { BookingCard } from './BookingCard';
import { Calendar, Clock, ArrowUpRight } from 'lucide-react';

interface DashboardProps {
  bookings: Booking[];
  onEditBooking?: (booking: any) => void;
  onAddNew?: () => void;
  onUpdateStatus: (id: string, status: Booking['status']) => void;
  onDelete: (id: string) => void;
  getTodayBookings: () => Booking[];
  getNextBooking: () => Booking | undefined;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  onEditBooking, 
  onAddNew, 
  onUpdateStatus, 
  onDelete,
  getTodayBookings,
  getNextBooking
}) => {
  const todayBookings = getTodayBookings();
  const nextBooking = getNextBooking();

  return (
    <div className="animate-fade-in" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Next Booking Spotlight */}
      {nextBooking && (
        <section>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--accent-color)' }}>
            <ArrowUpRight size={20} />
            <h2 style={{ fontSize: '1.2rem', margin: 0, textTransform: 'uppercase', letterSpacing: '1px' }}>Next Spotlight</h2>
          </div>
          <div className="card-featured" style={{ borderRadius: '24px', padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.8rem', marginBottom: '1.5rem', color: 'var(--text-primary)' }}>{nextBooking.customerName}</h3>
            <BookingCard booking={nextBooking} onUpdateStatus={onUpdateStatus} onEdit={onEditBooking} onDelete={onDelete} />
          </div>
        </section>
      )}

      {/* Today's Reminders */}
      <section>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Clock size={20} color="var(--accent-color)" />
            <h2 style={{ fontSize: '1.2rem', margin: 0 }}>Today's Tasks</h2>
          </div>
          <button 
            onClick={onAddNew}
            className="btn-primary" 
            style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', borderRadius: '12px' }}
          >
            + New Booking
          </button>
        </div>
        {todayBookings.length > 0 ? (
          <div>
            {todayBookings.map(b => (
              <BookingCard key={b.id} booking={b} onUpdateStatus={onUpdateStatus} onEdit={onEditBooking} onDelete={onDelete} />
            ))}
          </div>
        ) : (
          <div className="card-clean" style={{ textAlign: 'center', padding: '3rem', opacity: 0.6 }}>
            <Calendar size={48} style={{ margin: '0 auto 1rem', display: 'block' }} color="var(--text-secondary)" />
            <p style={{ color: 'var(--text-secondary)' }}>No bookings scheduled for today.</p>
          </div>
        )}
      </section>

      {/* Quick Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div className="card-clean" style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent-color)' }}>{todayBookings.length}</span>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Today</p>
        </div>
        {nextBooking && (
          <div className="card-clean" style={{ textAlign: 'center' }}>
             <Clock size={24} style={{ margin: '0.5rem auto' }} color="var(--accent-color)" />
             <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Upcoming</p>
          </div>
        )}
      </div>
    </div>
  );
};
