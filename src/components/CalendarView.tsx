import React, { useState } from 'react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  eachDayOfInterval 
} from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, PlusCircle } from 'lucide-react';
import type { Booking } from '../types/booking';
import { BookingCard } from './BookingCard';

interface CalendarViewProps {
  bookings: Booking[];
  onAddBooking: (date: string) => void;
  onUpdateStatus?: (id: string, status: Booking['status']) => void;
  onDelete?: (id: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ 
  bookings, 
  onAddBooking, 
  onUpdateStatus, 
  onDelete 
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const days = eachDayOfInterval({ start: startDate, end: endDate });

  const getBookingsForDay = (day: Date) => {
    return bookings.filter(b => isSameDay(new Date(b.dateTime), day));
  };

  return (
    <div className="animate-fade-in" style={{ padding: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', background: 'var(--card-bg)', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: '12px', boxShadow: 'var(--shadow-sm)' }}>
        <h2 style={{ margin: 0, fontSize: '1.4rem' }}>{format(currentMonth, 'MMMM yyyy')}</h2>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={prevMonth} className="btn-secondary" style={{ padding: '0.5rem' }}><ChevronLeft size={20} /></button>
          <button onClick={nextMonth} className="btn-secondary" style={{ padding: '0.5rem' }}><ChevronRight size={20} /></button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginBottom: '1.5rem' }}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
          <div key={d} style={{ textAlign: 'center', fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, paddingBottom: '0.5rem' }}>{d}</div>
        ))}
        {days.map((day: Date, i: number) => {
          const dayBookings = getBookingsForDay(day);
          const isSelected = isSameDay(day, selectedDate);
          const isCurrentMonth = isSameMonth(day, monthStart);

          return (
            <div 
              key={i} 
              onClick={() => setSelectedDate(day)}
              style={{
                aspectRatio: '1',
                padding: '4px',
                background: isSelected ? 'rgba(192, 158, 62, 0.1)' : 'var(--card-bg)',
                border: isSelected ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                borderRadius: '8px',
                cursor: 'pointer',
                opacity: isCurrentMonth ? 1 : 0.3,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                transition: 'all 0.2s ease'
              }}
            >
              <span style={{ fontSize: '0.9rem', fontWeight: isSameDay(day, new Date()) ? 700 : 400, color: isSameDay(day, new Date()) ? 'var(--accent-color)' : 'inherit' }}>{format(day, 'd')}</span>
              <div style={{ display: 'flex', gap: '2px', flexWrap: 'wrap', justifyContent: 'center' }}>
                {dayBookings.map((_: Booking, idx: number) => (
                  <div key={idx} style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--accent-color)' }} />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CalendarIcon size={18} color="var(--accent-color)" />
            <h3 style={{ margin: 0 }}>Bookings for {format(selectedDate, 'PP')}</h3>
          </div>
          <button 
            onClick={() => onAddBooking(format(selectedDate, "yyyy-MM-dd'T'10:00"))} 
            className="btn-primary" 
            style={{ padding: '0.4rem 1rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <PlusCircle size={14} /> Add Booking
          </button>
        </div>
        {getBookingsForDay(selectedDate).length > 0 ? (
          <div>
            {getBookingsForDay(selectedDate).map((b: Booking) => (
              <BookingCard key={b.id} booking={b} onUpdateStatus={onUpdateStatus} onDelete={onDelete} />
            ))}
          </div>
        ) : (
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>No bookings for this date.</p>
        )}
      </div>
    </div>
  );
};
