import { useState, useEffect, useCallback } from 'react';
import type { Booking } from '../types/booking';
import { 
  collection, 
  onSnapshot, 
  updateDoc, 
  deleteDoc, 
  doc, 
  setDoc,
  query, 
  orderBy,
  type QuerySnapshot,
  type DocumentData,
  onSnapshotsInSync,
  waitForPendingWrites
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';

/**
 * Generate a deterministic document ID from booking data.
 * Same booking details → same ID → at-most-once guarantee.
 * Uses a simple hash of: customerName + dateTime + phone1 + bagiOptionId
 */
const generateBookingId = (data: {
  customerName: string;
  dateTime: string;
  phone1: string;
  bagiOptionId: string;
}): string => {
  const raw = `${data.customerName}|${data.dateTime}|${data.phone1}|${data.bagiOptionId}`;
  // Simple but effective hash function (djb2)
  let hash = 5381;
  for (let i = 0; i < raw.length; i++) {
    hash = ((hash << 5) + hash) + raw.charCodeAt(i);
    hash = hash & hash; // Convert to 32-bit integer
  }
  // Convert to positive hex string with prefix
  return 'bk_' + Math.abs(hash).toString(16);
};

export const useBookings = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSynced, setIsSynced] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Track online/offline status
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Sync with Firestore (works offline via persistent cache)
  useEffect(() => {
    if (!user) {
      setBookings([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, `users/${user.uid}/bookings`), 
      orderBy('dateTime', 'asc')
    );

    // Listen with metadata changes to track sync state
    const unsubscribe = onSnapshot(
      q, 
      { includeMetadataChanges: true },
      (snapshot: QuerySnapshot<DocumentData>) => {
        const data = snapshot.docs.map((doc: any) => ({
          id: doc.id,
          ...doc.data()
        })) as Booking[];
        
        setBookings(data);
        setLoading(false);
        
        // hasPendingWrites = data is local-only, not yet synced to cloud
        setIsSynced(!snapshot.metadata.hasPendingWrites);
      },
      (error) => {
        console.error("Firestore Error:", error);
        // DON'T alert on offline errors — just log them
        if (error.code === 'permission-denied') {
          alert("Cloud Sync Access Denied. Please ensure you are logged in.");
        }
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [user]);

  // Global sync listener
  useEffect(() => {
    const unsubscribe = onSnapshotsInSync(db, () => {
      setIsSynced(true);
    });
    return unsubscribe;
  }, []);

  const triggerSync = async () => {
    try {
      setIsSynced(false);
      await waitForPendingWrites(db);
      setIsSynced(true);
    } catch (e) {
      console.error("Manual sync failed:", e);
    }
  };

  /**
   * Add a new booking using setDoc with a deterministic ID.
   * - Works offline: Firestore caches the write locally
   * - At-most-once: same booking data → same doc ID → no duplicates
   * - Auto-syncs when connectivity is restored
   */
  const addBooking = async (bookingData: Omit<Booking, 'id' | 'createdAt' | 'status'>) => {
    if (!user) return;
    
    const bookingId = generateBookingId({
      customerName: bookingData.customerName,
      dateTime: bookingData.dateTime,
      phone1: bookingData.phone1,
      bagiOptionId: bookingData.bagiOptionId
    });
    
    const newBooking = {
      ...bookingData,
      createdAt: new Date().toISOString(),
      status: 'Pending' as const,
    };

    // setDoc with a specific ID = idempotent write (at-most-once)
    // This resolves immediately when offline (cached locally)
    const docRef = doc(db, `users/${user.uid}/bookings`, bookingId);
    await setDoc(docRef, newBooking);
  };

  const updateStatus = async (id: string, status: Booking['status']) => {
    if (!user) return;
    const docRef = doc(db, `users/${user.uid}/bookings`, id);
    await updateDoc(docRef, { status });
  };

  const updateBooking = async (id: string, data: Partial<Booking>) => {
    if (!user) return;
    const docRef = doc(db, `users/${user.uid}/bookings`, id);
    await updateDoc(docRef, { ...data, updatedAt: new Date().toISOString() });
  };

  const deleteBooking = async (id: string) => {
    if (!user) return;
    const docRef = doc(db, `users/${user.uid}/bookings`, id);
    await deleteDoc(docRef);
  };

  const getTodayBookings = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    return bookings.filter(b => b.dateTime.startsWith(today));
  }, [bookings]);

  const getNextBooking = useCallback(() => {
    const now = new Date().getTime();
    return bookings
      .filter(b => new Date(b.dateTime).getTime() > now && b.status === 'Pending')
      .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime())[0];
  }, [bookings]);

  return { 
    bookings, 
    loading,
    isSynced,
    isOnline,
    addBooking, 
    triggerSync,
    updateStatus, 
    updateBooking,
    deleteBooking,
    getTodayBookings,
    getNextBooking
  };
};
