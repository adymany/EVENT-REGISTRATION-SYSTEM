import React, { useState, useEffect } from 'react';
import { useSettings } from '../hooks/useSettings';
import { useBookings } from '../hooks/useBookings';
import type { Booking } from '../types/booking';
import { 
  MapPin, 
  Phone, 
  User, 
  CheckCircle2, 
  Clock, 
  DollarSign, 
  CalendarCheck,
  Send,
  Check,
  UserPlus,
  MessageSquare
} from 'lucide-react';
import { format, addHours, differenceInHours, parseISO } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';

interface BookingFormProps {
  onSuccess: () => void;
  onCancel?: () => void;
  initialDate?: string;
  editBooking?: Booking | null;
}

export const BookingForm: React.FC<BookingFormProps> = ({ onSuccess, onCancel, initialDate, editBooking }) => {
  const { user } = useAuth();
  const { bagiTypes, addons } = useSettings();
  const { addBooking, updateBooking } = useBookings();
  const [showSuccess, setShowSuccess] = useState(false);

  const [formData, setFormData] = useState({
    customerName: '',
    location: '',
    startDate: '', // Separate Date
    startTime: '', // Separate Time
    endTime: '',   // Separate Time
    duration: 1,
    bagiOptionId: '',
    addonIds: [] as string[],
    phone1: '',
    phone2: '',
    totalPayment: 0,
    advancePayment: 0,
    balance: 0,
    status: 'Pending' as Booking['status']
  });

  // Convert Date/Time split to ISO for logic
  const getISO = (d: string, t: string) => (d && t ? `${d}T${t}` : '');
  
  // Convert ISO to split Date/Time for inputs
  const splitISO = (iso: string) => {
    if (!iso || !iso.includes('T')) return { d: '', t: '' };
    const [d, t] = iso.split('T');
    return { d, t: t.slice(0, 5) };
  };

  // Sync initialDate or editBooking
  useEffect(() => {
    if (editBooking) {
      const dt = parseISO(editBooking.dateTime);
      setFormData({
        customerName: editBooking.customerName,
        phone1: editBooking.phone1,
        phone2: editBooking.phone2 || '',
        location: editBooking.location,
        startDate: format(dt, 'yyyy-MM-dd'),
        startTime: format(dt, 'HH:mm'),
        endTime: editBooking.endTime ? format(parseISO(editBooking.endTime), 'HH:mm') : format(addHours(dt, 2), 'HH:mm'),
        duration: editBooking.duration,
        bagiOptionId: editBooking.bagiOptionId,
        addonIds: editBooking.addonIds,
        totalPayment: editBooking.totalPayment,
        advancePayment: editBooking.advancePayment,
        balance: editBooking.balance,
        status: editBooking.status
      });
    } else if (initialDate) {
      const { d, t } = splitISO(initialDate);
      handleStartTimeChange(d, t);
    }
  }, [editBooking, initialDate]);

  // Automatically select first bagi option if available
  useEffect(() => {
    if (bagiTypes.length > 0 && !formData.bagiOptionId) {
      setFormData(prev => ({ ...prev, bagiOptionId: bagiTypes[0].id }));
    }
  }, [bagiTypes]);

  // Handle bidirectional update
  const handleStartTimeChange = (d: string, t: string) => {
    const iso = getISO(d, t);
    let endISO = getISO(d, formData.endTime);
    if (iso && formData.duration) {
      try {
        endISO = format(addHours(parseISO(iso), formData.duration), "yyyy-MM-dd'T'HH:mm");
      } catch (e) {}
    }
    const { t: et } = splitISO(endISO);
    setFormData(prev => ({ ...prev, startDate: d, startTime: t, endTime: et }));
  };

  const handleEndDateTimeChange = (t: string) => {
    const endIso = getISO(formData.startDate, t);
    const startIso = getISO(formData.startDate, formData.startTime);
    let newDuration = formData.duration;
    if (startIso && endIso) {
      try {
        newDuration = differenceInHours(parseISO(endIso), parseISO(startIso));
        if (newDuration < 0) newDuration = 0;
      } catch (e) {}
    }
    setFormData(prev => ({ ...prev, endTime: t, duration: newDuration }));
  };

  const handleDurationChange = (val: number) => {
    const newDur = val;
    const startIso = getISO(formData.startDate, formData.startTime);
    let endISO = '';
    if (startIso && newDur >= 0) {
      try {
        endISO = format(addHours(parseISO(startIso), newDur), "yyyy-MM-dd'T'HH:mm");
      } catch (e) {}
    }
    const { t: et } = splitISO(endISO);
    setFormData(prev => ({ ...prev, duration: newDur, endTime: et }));
  };

  // Handle Price calculation
  useEffect(() => {
    const bal = formData.totalPayment - formData.advancePayment;
    setFormData(prev => ({ ...prev, balance: bal }));
  }, [formData.totalPayment, formData.advancePayment]);

  const toggleAddon = (id: string) => {
    setFormData(prev => ({
      ...prev,
      addonIds: prev.addonIds.includes(id) 
        ? prev.addonIds.filter(a => a !== id)
        : [...prev.addonIds, id]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!formData.bagiOptionId) return alert("Please select a Bagi Option");
    
    const startIso = getISO(formData.startDate, formData.startTime);
    const endIso = getISO(formData.startDate, formData.endTime);

    if (!startIso) return alert("Please provide Date and Time");

    if (editBooking) {
      await updateBooking(editBooking.id, {
        ...formData,
        dateTime: startIso,
        endTime: endIso
      } as any);
    } else {
      await addBooking({
        ...formData,
        dateTime: startIso,
        endTime: endIso
      } as any);
    }

    setShowSuccess(true);
  };

  const handleSendWhatsApp = () => {
    const selectedBagi = bagiTypes.find(b => b.id === formData.bagiOptionId)?.label || 'Bagi Service';
    const selectedAddons = addons
      .filter(a => formData.addonIds.includes(a.id))
      .map(a => a.label)
      .join(', ') || 'None';

    const message = `👑 *KGN BAGI SERVICES - BOOKING RECEIPT* 👑
----------------------------------------
👤 *Customer:* ${formData.customerName}
📍 *Location:* ${formData.location}
📅 *Date:* ${formData.startDate}
⏰ *Time:* ${formData.startTime}
⭐ *Service:* ${selectedBagi}
➕ *Add-ons:* ${selectedAddons}
----------------------------------------
💰 *Total Amount:* ₹${formData.totalPayment}
✅ *Advance Paid:* ₹${formData.advancePayment}
🔴 *Balance Due:* ₹${formData.balance}
----------------------------------------
🙏 *Thank you for choosing KGN Bagi!*`;

    const encodedMsg = encodeURIComponent(message);
    const phone = formData.phone1.replace(/\D/g, '');
    const waUrl = `https://wa.me/91${phone}?text=${encodedMsg}`;
    window.open(waUrl, '_blank');
  };

  const handleSendSMS = () => {
    const selectedBagi = bagiTypes.find(b => b.id === formData.bagiOptionId)?.label || 'Bagi';
    const message = `👑 KGN BAGI RECEIPT 👑\nName: ${formData.customerName}\nDate: ${formData.startDate} ${formData.startTime}\nService: ${selectedBagi}\nTotal: ₹${formData.totalPayment}\nAdv: ₹${formData.advancePayment}\nBal: ₹${formData.balance}\n- KGN Bagi Services`;

    const phone = formData.phone1.replace(/\D/g, '');
    
    if ((window as any).sms) {
      (window as any).sms.send(phone, message, { android: { intent: '' } }, 
        () => alert("✅ SMS Sent Successfully!"), 
        (e: any) => alert("❌ SMS Failed: " + JSON.stringify(e))
      );
    } else {
      // Fallback for web/unsupported
      window.open(`sms:${phone}?body=${encodeURIComponent(message)}`, '_blank');
    }
  };

  const handleSaveToContacts = () => {
    const selectedBagi = bagiTypes.find(b => b.id === formData.bagiOptionId)?.label || 'Service';
    // Format date as 10-Apr
    let formattedDate = formData.startDate;
    try {
      formattedDate = format(parseISO(formData.startDate), 'dd-MMM');
    } catch (e) {}

    const contactName = `${formData.customerName} ${formattedDate} ${selectedBagi}`;
    const vcard = `BEGIN:VCARD
VERSION:3.0
FN:${contactName}
TEL;TYPE=CELL:${formData.phone1}
END:VCARD`;

    const blob = new Blob([vcard], { type: 'text/vcard' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${formData.customerName.replace(/\s+/g, '_')}.vcf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const handleDone = () => {
    onSuccess();
    setFormData({
      customerName: '',
      location: '',
      startDate: '',
      startTime: '',
      endTime: '',
      duration: 1,
      bagiOptionId: bagiTypes[0]?.id || '',
      addonIds: [],
      phone1: '',
      phone2: '',
      totalPayment: 0,
      advancePayment: 0,
      balance: 0,
      status: 'Pending'
    });
    setShowSuccess(false);
  };

  if (showSuccess) {
    return (
      <div className="animate-fade-in" style={{ 
        padding: '2rem', 
        textAlign: 'center', 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        maxWidth: '500px', 
        margin: '2rem auto' 
      }}>
        <div style={{ 
          background: 'var(--success-color)', 
          color: 'white', 
          width: '80px', 
          height: '80px', 
          borderRadius: '50%', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          marginBottom: '1.5rem',
          boxShadow: '0 8px 24px rgba(5, 150, 105, 0.3)'
        }}>
          <Check size={48} strokeWidth={3} />
        </div>
        
        <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Booking Saved!</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2.5rem', fontWeight: 600 }}>Your booking details are safely stored in the cloud.</p>
        
        <div className="card-clean" style={{ width: '100%', textAlign: 'left', background: '#f8fafc', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Customer:</span>
            <span style={{ fontWeight: 800 }}>{formData.customerName}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Advance:</span>
            <span style={{ color: 'var(--success-color)', fontWeight: 800 }}>₹{formData.advancePayment}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Balance:</span>
            <span style={{ color: 'var(--error-color)', fontWeight: 800 }}>₹{formData.balance}</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
          <button 
            onClick={handleSendWhatsApp}
            className="btn-primary" 
            style={{ background: '#25D366', boxShadow: '0 6px 16px rgba(37, 211, 102, 0.3)' }}
          >
            <Send size={24} /> SEND WHATSAPP RECEIPT
          </button>

          <button 
            onClick={handleSendSMS}
            className="btn-primary" 
            style={{ background: '#3b82f6', boxShadow: '0 6px 16px rgba(59, 130, 246, 0.3)' }}
          >
            <MessageSquare size={24} /> SEND DIRECT SMS
          </button>

          <button 
            onClick={handleSaveToContacts}
            className="btn-primary" 
            style={{ background: 'var(--accent-color)', boxShadow: '0 6px 16px rgba(192, 158, 62, 0.3)' }}
          >
            <UserPlus size={24} /> SAVE TO CONTACTS
          </button>
          
          <button 
            onClick={handleDone}
            className="btn-secondary"
            style={{ padding: '1.2rem' }}
          >
            DONE & GO BACK
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ padding: '1rem', width: '100%' }}>
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '2.5rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>New Booking</h2>
        <p style={{ color: 'var(--text-secondary)', fontWeight: 800, fontSize: '1.2rem' }}>KGN Bagi Services Management</p>
      </div>
      
      <form onSubmit={handleSubmit}>
        {/* Customer Details */}
        <div className="card-clean mobile-stack" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '1.5rem' }}>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label><User size={20} color="var(--accent-color)" /> Customer Name</label>
            <input 
              required 
              type="text" 
              value={formData.customerName}
              onChange={e => setFormData({...formData, customerName: e.target.value})}
              placeholder="Full Name"
            />
          </div>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label><MapPin size={20} color="var(--accent-color)" /> Event Location</label>
            <input 
              required 
              type="text" 
              value={formData.location}
              onChange={e => setFormData({...formData, location: e.target.value})}
              placeholder="Venue Address"
            />
          </div>
        </div>

        {/* Start Time Section - SPLIT INPUTS */}
        <div className="card-clean" style={{ background: '#f8fafc', borderLeft: '8px solid var(--accent-color)' }}>
          <h4 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '1.2rem' }}>
            <Clock size={24} color="var(--accent-color)" /> Start Schedule
          </h4>
          <div className="mobile-stack" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Event Date</label>
              <input 
                required 
                type="date" 
                value={formData.startDate} 
                onChange={e => handleStartTimeChange(e.target.value, formData.startTime)} 
              />
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Arrival Time</label>
              <input 
                required 
                type="time" 
                value={formData.startTime} 
                onChange={e => handleStartTimeChange(formData.startDate, e.target.value)} 
              />
            </div>
          </div>
        </div>

        {/* Duration Middle Section */}
        <div className="card-clean" style={{ textAlign: 'center' }}>
          <div className="input-group" style={{ maxWidth: '250px', margin: '0 auto' }}>
            <label style={{ justifyContent: 'center' }}>Duration (Total Hours)</label>
            <input 
              required 
              type="number" 
              min="0" 
              step="0.5" 
              value={formData.duration} 
              onChange={e => handleDurationChange(parseFloat(e.target.value) || 0)} 
              style={{ textAlign: 'center', fontSize: '1.8rem', fontWeight: 900, color: 'var(--accent-color)' }}
            />
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Departure will auto-calculate based on duration.</p>
        </div>

        {/* Return/End Section - ONLY TIME */}
        <div className="card-clean" style={{ background: '#f1f5f9', opacity: 0.9 }}>
          <h4 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '1.2rem' }}>
            <Clock size={24} color="var(--text-secondary)" /> End Schedule
          </h4>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label>Departure Time</label>
            <input 
              required 
              type="time" 
              value={formData.endTime} 
              onChange={e => handleEndDateTimeChange(e.target.value)} 
            />
          </div>
        </div>

        {/* Contact Info */}
        <div className="card-clean mobile-stack" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label><Phone size={20} color="var(--accent-color)" /> Primary Phone</label>
            <input required type="tel" value={formData.phone1} onChange={e => setFormData({...formData, phone1: e.target.value})} placeholder="99XXXXXX00" />
          </div>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label>Secondary Phone</label>
            <input type="tel" value={formData.phone2} onChange={e => setFormData({...formData, phone2: e.target.value})} placeholder="Optional" />
          </div>
        </div>

        {/* Bagi Type Selection */}
        <div className="card-clean">
          <label style={{ display: 'block', fontWeight: 800, marginBottom: '1.5rem', fontSize: '1.2rem' }}>Select Service</label>
          <div className="selection-grid-responsive" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem' }}>
            {bagiTypes.map(type => (
              <div 
                key={type.id}
                onClick={() => setFormData({...formData, bagiOptionId: type.id})}
                style={{
                  border: formData.bagiOptionId === type.id ? '4px solid var(--accent-color)' : '2px solid var(--border-color)',
                  borderRadius: '20px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  position: 'relative',
                  background: formData.bagiOptionId === type.id ? 'rgba(192, 158, 62, 0.1)' : 'var(--card-bg)',
                  transition: 'all 0.2s ease',
                  transform: formData.bagiOptionId === type.id ? 'scale(1.02)' : 'none'
                }}
              >
                <img src={type.img} style={{ width: '100%', aspectRatio: '3/2', objectFit: 'cover', display: 'block' }} alt={type.label} />
                <div style={{ padding: '0.8rem', textAlign: 'center' }}>
                  <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>{type.label}</div>
                </div>
                {formData.bagiOptionId === type.id && (
                  <div style={{ position: 'absolute', top: '10px', right: '10px', background: 'var(--accent-color)', borderRadius: '50%', padding: '6px' }}>
                    <CheckCircle2 size={16} color="#fff" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Add-ons Selection */}
        {addons.length > 0 && (
          <div className="card-clean">
            <label style={{ display: 'block', fontWeight: 800, marginBottom: '1.5rem', fontSize: '1.2rem' }}>
              Optional Add-ons <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>(Select multiple)</span>
            </label>
            <div className="selection-grid-responsive" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem' }}>
              {addons.map(addon => (
                <div 
                  key={addon.id}
                  onClick={() => toggleAddon(addon.id)}
                  style={{
                    border: formData.addonIds.includes(addon.id) ? '4px solid var(--success-color)' : '2px solid var(--border-color)',
                    borderRadius: '20px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    position: 'relative',
                    background: formData.addonIds.includes(addon.id) ? 'rgb(5 150 105 / 10%)' : 'var(--card-bg)',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <img src={addon.img} style={{ width: '100%', aspectRatio: '3/2', objectFit: 'cover', display: 'block', opacity: formData.addonIds.includes(addon.id) ? 1 : 0.7 }} alt={addon.label} />
                  <div style={{ padding: '0.6rem', textAlign: 'center', fontSize: '0.9rem', fontWeight: 800 }}>{addon.label}</div>
                  
                  {/* Always show checkbox to indicate multi-select */}
                  <div style={{ position: 'absolute', top: '8px', right: '8px', background: formData.addonIds.includes(addon.id) ? 'var(--success-color)' : 'rgba(255,255,255,0.8)', borderRadius: '50%', padding: '4px', border: formData.addonIds.includes(addon.id) ? 'none' : '2px solid var(--border-color)' }}>
                    {formData.addonIds.includes(addon.id) ? <CheckCircle2 size={14} color="#fff" /> : <div style={{ width: 14, height: 14 }} />}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pricing & Negotiation */}
        <div className="card-clean" style={{ background: '#f0f9ff', border: '3px solid #7dd3fc' }}>
          <h4 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '1.2rem', color: '#0369a1' }}>
            <DollarSign size={24} /> Price Negotiation
          </h4>
          <div className="selection-grid-responsive" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Deal Total (₹)</label>
              <input 
                required 
                type="number" 
                min="0" 
                value={formData.totalPayment || ''} 
                onChange={e => setFormData({...formData, totalPayment: parseFloat(e.target.value) || 0})} 
                style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0369a1' }}
              />
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Advance (₹)</label>
              <input 
                required 
                type="number" 
                min="0" 
                value={formData.advancePayment || ''} 
                onChange={e => setFormData({...formData, advancePayment: parseFloat(e.target.value) || 0})} 
                style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--success-color)' }}
              />
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Balance (₹)</label>
              <input 
                readOnly 
                type="text" 
                value={new Intl.NumberFormat('en-IN').format(formData.balance)} 
                style={{ background: '#e0f2fe', fontSize: '1.5rem', fontWeight: 900, color: formData.balance > 0 ? 'var(--error-color)' : 'var(--success-color)' }} 
              />
            </div>
          </div>
        </div>

        <button type="submit" className="btn-primary" style={{ marginTop: '2.5rem', padding: '1.75rem' }}>
          <CalendarCheck size={28} /> {editBooking ? 'UPDATE BOOKING' : 'REGISTER BOOKING'}
        </button>

        {editBooking && (
          <button 
            type="button" 
            onClick={onCancel}
            className="btn-secondary" 
            style={{ marginTop: '1rem', padding: '1rem', width: '100%' }}
          >
            CANCEL EDITING
          </button>
        )}
      </form>
    </div>
  );
};
