import { useState, useEffect } from 'react';
import type { ConfigItem } from '../types/booking';
import { 
  doc, 
  onSnapshot, 
  setDoc,
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  writeBatch,
  query,
  orderBy
} from 'firebase/firestore';
import type { DocumentSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import type { Booking } from '../types/booking';

export interface Snapshot{
  id: string;
  label: string;
  timestamp: string;
  bookingCount: number;
  bagiCount: number;
  addonCount: number;
}

export const useSettings = () => {
  const { user } = useAuth();
  const [bagiTypes, setBagiTypes] = useState<ConfigItem[]>([]);
  const [addons, setAddons] = useState<ConfigItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);

  const defaultBagiTypes: ConfigItem[] = [
    { id: 'horse', label: 'Horse', desc: 'Single Horse Service', img: 'https://placehold.co/400x300/f3f4f6/111827?text=Horse' },
    { id: 'bagi1', label: 'Bagi 1', desc: 'Bagi Service 1', img: 'https://placehold.co/400x300/f3f4f6/111827?text=Bagi+1' },
    { id: 'bagi2', label: 'Bagi 2', desc: 'Bagi Service 2', img: 'https://placehold.co/400x300/f3f4f6/111827?text=Bagi+2' }
  ];

  const defaultAddons: ConfigItem[] = [
    { id: 'Jhummar', label: 'Jhummar', desc: 'Decorative Chandelier Umbrella', img: 'https://placehold.co/400x300/f3f4f6/1f2937?text=Jhummar' }
  ];

  // ── Settings Listener (real-time sync) ──
  useEffect(() => {
    if (!user) {
      setBagiTypes([]);
      setAddons([]);
      setLoading(false);
      return;
    }

    const docRef = doc(db, `users/${user.uid}/settings`, 'config');
    
    const unsubscribe = onSnapshot(docRef, (snapshot: DocumentSnapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setBagiTypes(data.bagiTypes || defaultBagiTypes);
        setAddons(data.addons || defaultAddons);
        setLoading(false);
      } else {
        console.log("useSettings: No config found, creating defaults...");
        setDoc(docRef, { bagiTypes: defaultBagiTypes, addons: defaultAddons })
          .then(() => setLoading(false))
          .catch(err => {
            console.error("useSettings: setDoc error:", err);
            setLoading(false);
          });
      }
    }, (error) => {
      console.error("useSettings: onSnapshot error:", error);
      setBagiTypes(defaultBagiTypes);
      setAddons(defaultAddons);
      setLoading(false);
    });

    return unsubscribe;
  }, [user]);

  // ── Snapshots Listener (real-time list) ──
  useEffect(() => {
    if (!user) {
      setSnapshots([]);
      return;
    }

    const q = query(
      collection(db, `users/${user.uid}/snapshots`),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const items: Snapshot[] = snap.docs.map(d => ({
        id: d.id,
        label: d.data().label || 'Untitled',
        timestamp: d.data().timestamp || '',
        bookingCount: d.data().bookingCount || 0,
        bagiCount: d.data().bagiCount || 0,
        addonCount: d.data().addonCount || 0
      }));
      setSnapshots(items);
    });

    return unsubscribe;
  }, [user]);

  const updateCloud = async (newBagi: ConfigItem[], newAddons: ConfigItem[]) => {
    if (!user) return;
    const docRef = doc(db, `users/${user.uid}/settings`, 'config');
    await setDoc(docRef, { bagiTypes: newBagi, addons: newAddons });
  };

  const addBagiType = (item: ConfigItem) => updateCloud([...bagiTypes, item], addons);
  const updateBagiType = (updated: ConfigItem) => 
    updateCloud(bagiTypes.map(i => i.id === updated.id ? updated : i), addons);
  const deleteBagiType = (id: string) => 
    updateCloud(bagiTypes.filter(i => i.id !== id), addons);

  const addAddon = (item: ConfigItem) => updateCloud(bagiTypes, [...addons, item]);
  const updateAddon = (updated: ConfigItem) => 
    updateCloud(bagiTypes, addons.map(i => i.id === updated.id ? updated : i));
  const deleteAddon = (id: string) => 
    updateCloud(bagiTypes, addons.filter(i => i.id !== id));

  // ══════════════════════════════════════════
  //  SNAPSHOT SYSTEM (Firestore-based)
  // ══════════════════════════════════════════

  /** Create a restore point (snapshot) of the current state */
  const createSnapshot = async (label: string) => {
    if (!user) return;

    const bookingsSnap = await getDocs(collection(db, `users/${user.uid}/bookings`));
    const allBookings = bookingsSnap.docs.map(d => ({ id: d.id, ...d.data() })) as Booking[];

    const snapshotData = {
      label,
      timestamp: new Date().toISOString(),
      bookingCount: allBookings.length,
      bagiCount: bagiTypes.length,
      addonCount: addons.length,
      data: {
        bookings: allBookings,
        settings: { bagiTypes, addons }
      }
    };

    await addDoc(collection(db, `users/${user.uid}/snapshots`), snapshotData);
  };

  /** Restore from a specific snapshot */
  const restoreSnapshot = async (snapshotId: string) => {
    if (!user) return;

    const snapDocs = await getDocs(collection(db, `users/${user.uid}/snapshots`));
    const target = snapDocs.docs.find(d => d.id === snapshotId);
    if (!target) {
      alert("❌ Snapshot not found.");
      return;
    }

    const snapData = target.data();
    const { bookings, settings } = snapData.data || {};

    if (!bookings || !settings) {
      alert("❌ Invalid snapshot data.");
      return;
    }

    const batch = writeBatch(db);

    // 1) Wipe existing bookings
    const existingBookings = await getDocs(collection(db, `users/${user.uid}/bookings`));
    existingBookings.docs.forEach(d => batch.delete(d.ref));

    // 2) Restore settings
    const settingsRef = doc(db, `users/${user.uid}/settings`, 'config');
    batch.set(settingsRef, settings);

    // 3) Restore bookings
    bookings.forEach((b: any) => {
      const bRef = doc(db, `users/${user.uid}/bookings`, b.id);
      const { id, ...rest } = b;
      batch.set(bRef, rest);
    });

    await batch.commit();
    alert("✅ Restored successfully! Refreshing...");
    window.location.reload();
  };

  /** Delete a snapshot */
  const deleteSnapshot = async (snapshotId: string) => {
    if (!user) return;
    await deleteDoc(doc(db, `users/${user.uid}/snapshots`, snapshotId));
  };

  /** Export current state as JSON download (local file backup) */
  const exportLocalBackup = async () => {
    if (!user) return;

    const bookingsSnap = await getDocs(collection(db, `users/${user.uid}/bookings`));
    const allBookings = bookingsSnap.docs.map(d => ({ id: d.id, ...d.data() })) as Booking[];

    const data = {
      bookings: allBookings,
      settings: { bagiTypes, addons },
      timestamp: new Date().toISOString(),
      version: '2.0'
    };

    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    a.download = `kgn_bagi_backup_${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  /** Import a JSON backup file */
  const importLocalBackup = async (jsonData: any) => {
    if (!user || !jsonData.bookings || !jsonData.settings) {
      throw new Error("Invalid backup file format");
    }

    const batch = writeBatch(db);

    // Wipe existing bookings
    const existingBookings = await getDocs(collection(db, `users/${user.uid}/bookings`));
    existingBookings.docs.forEach(d => batch.delete(d.ref));

    // Set settings
    const settingsRef = doc(db, `users/${user.uid}/settings`, 'config');
    batch.set(settingsRef, jsonData.settings);

    // Insert bookings
    jsonData.bookings.forEach((b: any) => {
      const bRef = doc(db, `users/${user.uid}/bookings`, b.id);
      const { id, ...rest } = b;
      batch.set(bRef, rest);
    });

    await batch.commit();
    alert("✅ Data Restored Successfully! Refreshing...");
    window.location.reload();
  };

  return {
    bagiTypes,
    addBagiType,
    updateBagiType,
    deleteBagiType,
    addons,
    addAddon,
    updateAddon,
    deleteAddon,
    loading,
    // Snapshot system
    snapshots,
    createSnapshot,
    restoreSnapshot,
    deleteSnapshot,
    // Local file backup
    exportLocalBackup,
    importLocalBackup
  };
};
