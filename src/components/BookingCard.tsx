import React, { useState, useEffect } from 'react';
import type { Booking } from '../types/booking';
import { useSettings } from '../hooks/useSettings';
import { Calendar, MapPin, Phone, User, Package, Clock, Trash2, Pencil } from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface BookingCardProps {
  booking: Booking;
  onUpdateStatus?: (id: string, status: Booking['status']) => void;
  onDelete?: (id: string) => void;
  onEdit?: (booking: Booking) => void;
}

export const BookingCard: React.FC<BookingCardProps> = ({ booking, onUpdateStatus, onDelete, onEdit }) => {
  const { bagiTypes, addons } = useSettings();
  
  const startTime = parseISO(booking.dateTime);
  const endTime = booking.endTime ? parseISO(booking.endTime) : null;
  
  const formattedDate = format(startTime, 'EEEE, d MMMM yyyy');
  const formattedTime = format(startTime, 'hh:mm a');
  const formattedEndTime = endTime ? format(endTime, 'hh:mm a') : '';

  const bagiLabel = bagiTypes.find(t => t.id === booking.bagiOptionId)?.label || booking.bagiOptionId;
  const selectedAddons = addons.filter(a => booking.addonIds.includes(a.id));

  const statusColors = {
    Pending: 'var(--accent-color)',
    Completed: 'var(--success-color)',
    Cancelled: 'var(--error-color)'
  };
  
  const [isDeleting, setIsDeleting] = useState(false);
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    let timer: any;
    if (isDeleting && countdown > 0) {
      timer = setTimeout(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    } else if (isDeleting && countdown === 0) {
      setIsDeleting(false);
      setCountdown(3);
    }
    return () => clearTimeout(timer);
  }, [isDeleting, countdown]);

  const handleDelete = () => {
    if (!isDeleting) {
      setIsDeleting(true);
      setCountdown(3);
    } else {
      onDelete?.(booking.id);
      setIsDeleting(false);
      setCountdown(3);
    }
  };

  return (
    <div className="card-clean animate-fade-in" style={{ marginBottom: '1.5rem', borderLeft: `8px solid ${statusColors[booking.status]}` }}>
      {/* Header: Name and Status */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 900, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.6rem', lineHeight: 1.2 }}>
            <User size={24} color="var(--accent-color)" /> {booking.customerName}
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)', fontSize: '1rem', fontWeight: 700, marginTop: '0.5rem' }}>
            <MapPin size={18} /> {booking.location}
          </div>
        </div>
        <span style={{ 
          background: `${statusColors[booking.status]}15`, 
          color: statusColors[booking.status],
          border: `2px solid ${statusColors[booking.status]}`,
          padding: '6px 14px',
          borderRadius: '12px',
          fontSize: '0.9rem',
          fontWeight: 900,
          textTransform: 'uppercase'
        }}>
          {booking.status}
        </span>
      </div>

      {/* Main Info Grid - Mobile Stacked */}
      <div className="mobile-stack" style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.7fr', gap: '1.25rem', marginBottom: '1.25rem' }}>
        <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem' }}>
            <Calendar size={20} color="var(--text-primary)" />
            <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>{formattedDate}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-secondary)', fontSize: '1rem', fontWeight: 700 }}>
            <Clock size={20} />
            <span>{formattedTime} → {formattedEndTime}</span>
          </div>
          <div style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--accent-color)', marginLeft: '1.6rem', marginTop: '0.25rem' }}>
            ({booking.duration} Hours Duration)
          </div>
        </div>

        <div style={{ background: 'rgba(192, 158, 62, 0.08)', padding: '1rem', borderRadius: '16px', border: '1px solid rgba(192, 158, 62, 0.2)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
            <Package size={20} color="var(--accent-color)" />
            <span style={{ fontWeight: 900, fontSize: '1.1rem', color: 'var(--accent-color)' }}>{bagiLabel}</span>
          </div>
          {selectedAddons.length > 0 && (
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 700, paddingLeft: '1.6rem' }}>
              + {selectedAddons.map(a => a.label).join(', ')}
            </div>
          )}
        </div>
      </div>

      {/* Payment Information - Three Columns */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))', 
        gap: '0.75rem', 
        padding: '0.75rem', 
        background: '#f0f9ff', 
        borderRadius: '16px',
        border: '2px solid #bae6fd',
        marginBottom: '1.25rem'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.8rem', color: '#0369a1', fontWeight: 800, textTransform: 'uppercase' }}>Total</div>
          <div style={{ fontWeight: 900, fontSize: '1.2rem', color: '#0369a1' }}>₹{new Intl.NumberFormat('en-IN').format(booking.totalPayment)}</div>
        </div>
        <div style={{ textAlign: 'center', borderLeft: '2px solid #bae6fd', borderRight: '2px solid #bae6fd' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--success-color)', fontWeight: 800, textTransform: 'uppercase' }}>Paid</div>
          <div style={{ fontWeight: 900, fontSize: '1.2rem', color: 'var(--success-color)' }}>₹{new Intl.NumberFormat('en-IN').format(booking.advancePayment)}</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 800, textTransform: 'uppercase' }}>Balance</div>
          <div style={{ fontWeight: 900, fontSize: '1.2rem', color: booking.balance > 0 ? 'var(--error-color)' : 'var(--success-color)' }}>₹{new Intl.NumberFormat('en-IN').format(booking.balance)}</div>
        </div>
      </div>

      {/* Phone Numbers */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', padding: '1rem', background: '#f1f5f9', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
        <a href={`tel:${booking.phone1}`} style={{ color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', fontSize: '1.1rem', fontWeight: 800 }}>
          <Phone size={20} color="var(--accent-color)" /> {booking.phone1}
        </a>
        {booking.phone2 && (
          <a href={`tel:${booking.phone2}`} style={{ color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', fontSize: '1.1rem', fontWeight: 800 }}>
            <Phone size={20} color="var(--accent-color)" /> {booking.phone2}
          </a>
        )}
      </div>

      {/* Action Buttons */}
      {onUpdateStatus && (
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column',
          gap: '1rem',
          marginTop: '1.5rem',
          borderTop: '1px solid var(--border-color)',
          paddingTop: '1.5rem'
        }}>
          {/* Primary State Actions - Stacked Full Width for Big Fingers */}
          {booking.status === 'Pending' && (
            <>
              <button 
                onClick={() => onUpdateStatus(booking.id, 'Completed')}
                className="btn-primary" 
                style={{ 
                  minHeight: '52px',
                  fontSize: '1rem', 
                  background: 'var(--success-color)', 
                  width: '100%', 
                  fontWeight: 900, 
                  boxShadow: '0 4px 12px rgba(5, 150, 105, 0.2)',
                  borderRadius: '16px'
                }}
              >
                COMPLETE BOOKING
              </button>
              <button 
                onClick={() => onUpdateStatus(booking.id, 'Cancelled')}
                className="btn-secondary" 
                style={{ 
                  minHeight: '52px',
                  fontSize: '1rem', 
                  color: 'var(--error-color)', 
                  borderColor: 'var(--error-color)', 
                  fontWeight: 900,
                  borderRadius: '16px',
                  background: 'rgba(220, 38, 38, 0.02)'
                }}
              >
                CANCEL BOOKING
              </button>
            </>
          )}

          {/* Utility Actions - Side by Side but Large Tap Targets */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <button 
              onClick={() => onEdit?.(booking)}
              className="btn-secondary"
              style={{ 
                minHeight: '52px',
                fontSize: '0.95rem', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                gap: '0.6rem',
                background: '#f8fafc',
                borderRadius: '14px',
                fontWeight: 800
              }}
            >
              <Pencil size={18} /> Edit
            </button>
            <button 
              onClick={handleDelete}
              className="btn-secondary"
              style={{ 
                minHeight: '52px',
                fontSize: '0.95rem', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                gap: '0.6rem',
                color: isDeleting ? 'white' : 'var(--error-color)',
                borderColor: isDeleting ? 'var(--error-color)' : 'rgba(220, 38, 38, 0.2)',
                background: isDeleting ? 'var(--error-color)' : 'rgba(220, 38, 38, 0.05)',
                borderRadius: '14px',
                fontWeight: 800,
                transition: 'all 0.2s ease'
              }}
            >
              {isDeleting ? (
                <>CONFIRM? ({countdown}s)</>
              ) : (
                <><Trash2 size={18} /> Remove</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
