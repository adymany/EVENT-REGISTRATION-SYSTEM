import React, { useState } from 'react';
import { BookingCard } from './BookingCard';
import { Search, SlidersHorizontal } from 'lucide-react';
import type { Booking } from '../types/booking';

interface HistoryProps {
  bookings: Booking[];
  onEditBooking?: (booking: Booking) => void;
  onUpdateStatus: (id: string, status: Booking['status']) => void;
  onDelete: (id: string) => void;
}

export const History: React.FC<HistoryProps> = ({ bookings, onEditBooking, onUpdateStatus, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<string>('All');

  const filteredBookings = bookings.filter(b => {
    const matchesSearch = b.customerName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         b.phone1.includes(searchTerm) || 
                         b.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'All' || b.status === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="animate-fade-in" style={{ padding: '1rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Search Name / Phone / Location"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '40px' }}
          />
        </div>
        <div style={{ position: 'relative' }}>
          <div style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
             <SlidersHorizontal size={14} color="var(--accent-color)" />
          </div>
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{ width: '120px', paddingRight: '30px' }}
          >
            <option value="All">All</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div>
        {filteredBookings.length > 0 ? (
          filteredBookings.map(b => (
            <BookingCard key={b.id} booking={b} onUpdateStatus={onUpdateStatus} onDelete={onDelete} onEdit={onEditBooking} />
          ))
        ) : (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
            <p>No bookings found.</p>
          </div>
        )}
      </div>
    </div>
  );
};
