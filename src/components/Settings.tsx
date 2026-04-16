import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useSettings } from '../hooks/useSettings';
import { Plus, Trash2, Image as ImageIcon, LogOut, Upload, Download, RefreshCw, Move, ZoomIn, ZoomOut, X, Check, Clock, Archive, RotateCcw, Save } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

/* ── Crop Modal ─────────────────────────────────────────────── */
interface CropModalProps {
  imageSrc: string;
  onConfirm: (croppedDataUrl: string) => void;
  onCancel: () => void;
}

const CROP_W = 600;
const CROP_H = 400;

const CropModal: React.FC<CropModalProps> = ({ imageSrc, onConfirm, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  useEffect(() => {
    const img = new window.Image();
    img.onload = () => {
      imgRef.current = img;
      const scaleX = CROP_W / img.width;
      const scaleY = CROP_H / img.height;
      const fitScale = Math.max(scaleX, scaleY);
      setScale(fitScale);
      setOffset({
        x: (CROP_W - img.width * fitScale) / 2,
        y: (CROP_H - img.height * fitScale) / 2
      });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, CROP_W, CROP_H);
    ctx.drawImage(img, offset.x, offset.y, img.width * scale, img.height * scale);
  }, [scale, offset]);

  const handlePointerDown = (e: React.PointerEvent) => {
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setOffset({
      x: dragStart.current.ox + (e.clientX - dragStart.current.x),
      y: dragStart.current.oy + (e.clientY - dragStart.current.y)
    });
  };
  const handlePointerUp = () => setDragging(false);

  const adjustZoom = useCallback((delta: number) => {
    setScale(prev => {
      const next = Math.max(0.1, prev + delta);
      const img = imgRef.current;
      if (img) {
        setOffset(o => ({
          x: o.x - (img.width * delta) / 2,
          y: o.y - (img.height * delta) / 2
        }));
      }
      return next;
    });
  }, []);

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onConfirm(canvas.toDataURL('image/png'));
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(0,0,0,0.85)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '1rem'
    }}>
      <h3 style={{ color: '#fff', marginBottom: '0.75rem', fontSize: '1.2rem' }}>
        <Move size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
        Drag to position · Pinch to resize
      </h3>

      <div style={{
        width: '100%', maxWidth: CROP_W, aspectRatio: `${CROP_W}/${CROP_H}`,
        borderRadius: 16, overflow: 'hidden', border: '3px solid var(--accent-color)',
        touchAction: 'none', cursor: dragging ? 'grabbing' : 'grab'
      }}>
        <canvas
          ref={canvasRef}
          width={CROP_W}
          height={CROP_H}
          style={{ width: '100%', height: '100%', display: 'block' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
        <button onClick={() => adjustZoom(-0.05)} style={zoomBtnStyle}><ZoomOut size={22} /></button>
        <span style={{ color: '#fff', fontSize: '1rem', display: 'flex', alignItems: 'center' }}>
          {Math.round(scale * 100)}%
        </span>
        <button onClick={() => adjustZoom(0.05)} style={zoomBtnStyle}><ZoomIn size={22} /></button>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '1.25rem', width: '100%', maxWidth: 350 }}>
        <button onClick={onCancel} style={{ ...actionBtnStyle, background: '#64748b' }}>
          <X size={20} /> Cancel
        </button>
        <button onClick={handleConfirm} style={{ ...actionBtnStyle, background: 'var(--accent-color)' }}>
          <Check size={20} /> Use Photo
        </button>
      </div>
    </div>
  );
};

const zoomBtnStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%',
  width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center',
  color: '#fff', cursor: 'pointer'
};
const actionBtnStyle: React.CSSProperties = {
  flex: 1, padding: '1rem', borderRadius: 14, border: 'none', color: '#fff',
  fontWeight: 800, fontSize: '1.1rem', cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
};

/* ── Settings Component ─────────────────────────────────────── */
export const Settings: React.FC = () => {
  const { 
    bagiTypes, addBagiType, deleteBagiType, 
    addons, addAddon, deleteAddon, 
    snapshots, createSnapshot, restoreSnapshot, deleteSnapshot,
    exportLocalBackup, importLocalBackup
  } = useSettings();
  const { user, logout } = useAuth();
  
  const [newBagi, setNewBagi] = useState({ label: '', desc: '', img: '' });
  const [newAddon, setNewAddon] = useState({ label: '', desc: '', img: '' });

  // Crop modal state
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<'bagi' | 'addon'>('bagi');

  // Snapshot creation
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'bagi' | 'addon') => {
    const target = e.target;
    const file = target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("❌ Image is too large. Please select an image under 10MB.");
      target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setCropSrc(ev.target?.result as string);
      setCropTarget(type);
    };
    reader.readAsDataURL(file);
    target.value = '';
  };

  const handleCropConfirm = (croppedDataUrl: string) => {
    if (cropTarget === 'bagi') {
      setNewBagi(prev => ({ ...prev, img: croppedDataUrl }));
    } else {
      setNewAddon(prev => ({ ...prev, img: croppedDataUrl }));
    }
    setCropSrc(null);
  };

  const handleRestoreLocal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (window.confirm("⚠️ Are you sure? This will overwrite all current data.")) {
          await importLocalBackup(json);
        }
      } catch (err) {
        alert("❌ Invalid JSON file.");
      }
    };
    reader.readAsText(file);
  };

  const handleAddBagi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBagi.label) return;
    addBagiType({
      id: newBagi.label.replace(/\s+/g, '-').toLowerCase(),
      label: newBagi.label,
      desc: newBagi.desc,
      img: newBagi.img || `https://placehold.co/400x300/f3f4f6/1f2937?text=${newBagi.label}`
    });
    setNewBagi({ label: '', desc: '', img: '' });
  };

  const handleAddAddon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddon.label) return;
    addAddon({
      id: newAddon.label.replace(/\s+/g, '-').toLowerCase(),
      label: newAddon.label,
      desc: newAddon.desc,
      img: newAddon.img || `https://placehold.co/400x300/f3f4f6/1f2937?text=${newAddon.label}`
    });
    setNewAddon({ label: '', desc: '', img: '' });
  };

  const handleCreateSnapshot = async () => {
    if (!snapshotLabel.trim()) {
      alert("Please enter a name for this restore point.");
      return;
    }
    setIsSaving(true);
    try {
      await createSnapshot(snapshotLabel.trim());
      setSnapshotLabel('');
      alert("✅ Restore point created!");
    } catch (err) {
      alert("❌ Failed to create restore point.");
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch { return iso; }
  };

  return (
    <div className="animate-fade-in" style={{ padding: '1rem', maxWidth: '800px', margin: '0 auto' }}>
      {/* Image Crop Modal */}
      {cropSrc && (
        <CropModal
          imageSrc={cropSrc}
          onConfirm={handleCropConfirm}
          onCancel={() => setCropSrc(null)}
        />
      )}

      <h2 style={{ marginBottom: '2rem', fontSize: '1.8rem', textAlign: 'center' }}>Configuration Settings</h2>

      {/* Main Bagi Types Section */}
      <section style={{ marginBottom: '3rem' }}>
        <h3 style={{ borderBottom: '2px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.5rem', color: 'var(--accent-color)' }}>Manage Bagi Types</h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          {bagiTypes.map(b => (
            <div key={b.id} className="card-clean" style={{ padding: '0', overflow: 'hidden', position: 'relative' }}>
              <button 
                onClick={() => deleteBagiType(b.id)} 
                style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '50%', padding: '0.4rem', cursor: 'pointer', boxShadow: 'var(--shadow-sm)' }}
              >
                <Trash2 size={16} color="var(--error-color)" />
              </button>
              <img src={b.img} alt={b.label} style={{ width: '100%', aspectRatio: '3/2', objectFit: 'cover', display: 'block' }} />
              <div style={{ padding: '1rem' }}>
                <h4 style={{ margin: '0 0 0.25rem 0' }}>{b.label}</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>{b.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddBagi} className="card-clean" style={{ background: '#f9fafb', display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 1fr' }}>
          <h4 style={{ gridColumn: '1 / -1', margin: 0 }}>Add New Bagi Option</h4>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label>Title</label>
            <input required placeholder="e.g. Royal Cart" value={newBagi.label} onChange={e => setNewBagi({...newBagi, label: e.target.value})} />
          </div>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label>Description (Optional)</label>
            <input placeholder="e.g. Vintage 4-seater" value={newBagi.desc} onChange={e => setNewBagi({...newBagi, desc: e.target.value})} />
          </div>
          <div className="input-group" style={{ gridColumn: '1 / -1', marginBottom: 0 }}>
            <label><ImageIcon size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} /> Photo</label>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '0.5rem' }}>
              {newBagi.img && <img src={newBagi.img} alt="Preview" style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px', border: '2px solid var(--accent-color)' }} />}
              <div style={{ flex: 1, position: 'relative' }}>
                <input type="file" accept="image/*" onChange={e => handleImageUpload(e, 'bagi')} style={{ display: 'none' }} id="bagi-image-upload" />
                <label htmlFor="bagi-image-upload" className="btn-primary" style={{ background: 'none', color: 'var(--accent-color)', border: '2px dashed var(--accent-color)', width: '100%', display: 'flex', justifyContent: 'center', gap: '0.5rem', padding: '0.75rem', cursor: 'pointer' }}>
                  <Upload size={18} /> {newBagi.img ? 'Change Photo' : 'Upload Photo'}
                </label>
              </div>
            </div>
          </div>
          <button type="submit" className="btn-primary" style={{ gridColumn: '1 / -1' }}>
            <Plus size={18} /> Add Option
          </button>
        </form>
      </section>

      {/* Addons Section */}
      <section>
        <h3 style={{ borderBottom: '2px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.5rem', color: 'var(--accent-color)' }}>Manage Optional Add-ons</h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          {addons.map(a => (
            <div key={a.id} className="card-clean" style={{ padding: '0', overflow: 'hidden', position: 'relative' }}>
              <button 
                onClick={() => deleteAddon(a.id)} 
                style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '50%', padding: '0.4rem', cursor: 'pointer', boxShadow: 'var(--shadow-sm)' }}
              >
                <Trash2 size={16} color="var(--error-color)" />
              </button>
              <img src={a.img} alt={a.label} style={{ width: '100%', aspectRatio: '3/2', objectFit: 'cover', display: 'block' }} />
              <div style={{ padding: '1rem' }}>
                <h4 style={{ margin: '0 0 0.25rem 0' }}>{a.label}</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>{a.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddAddon} className="card-clean" style={{ background: '#f9fafb', display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 1fr' }}>
          <h4 style={{ gridColumn: '1 / -1', margin: 0 }}>Add New Add-on</h4>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label>Title</label>
            <input required placeholder="e.g. LED Lights" value={newAddon.label} onChange={e => setNewAddon({...newAddon, label: e.target.value})} />
          </div>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label>Description (Optional)</label>
            <input placeholder="e.g. Bright party lights" value={newAddon.desc} onChange={e => setNewAddon({...newAddon, desc: e.target.value})} />
          </div>
          <div className="input-group" style={{ gridColumn: '1 / -1', marginBottom: 0 }}>
            <label><ImageIcon size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} /> Photo</label>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '0.5rem' }}>
              {newAddon.img && <img src={newAddon.img} alt="Preview" style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px', border: '2px solid var(--accent-color)' }} />}
              <div style={{ flex: 1, position: 'relative' }}>
                <input type="file" accept="image/*" onChange={e => handleImageUpload(e, 'addon')} style={{ display: 'none' }} id="addon-image-upload" />
                <label htmlFor="addon-image-upload" className="btn-primary" style={{ background: 'none', color: 'var(--accent-color)', border: '2px dashed var(--accent-color)', width: '100%', display: 'flex', justifyContent: 'center', gap: '0.5rem', padding: '0.75rem', cursor: 'pointer' }}>
                  <Upload size={18} /> {newAddon.img ? 'Change Photo' : 'Upload Photo'}
                </label>
              </div>
            </div>
          </div>
          <button type="submit" className="btn-primary" style={{ gridColumn: '1 / -1' }}>
            <Plus size={18} /> Add Optional Extra
          </button>
        </form>
      </section>

      {/* ══════ SNAPSHOT / RESTORE POINTS SECTION ══════ */}
      <section style={{ marginTop: '4rem' }}>
        <h3 style={{ borderBottom: '2px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.5rem', color: 'var(--accent-color)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Archive size={20} /> Restore Points
        </h3>

        {/* Create Snapshot */}
        <div className="card-clean" style={{ background: '#f0fdf4', border: '2px solid #bbf7d0' }}>
          <h4 style={{ color: '#166534', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <Save size={18} /> Create Restore Point
          </h4>
          <p style={{ fontSize: '0.85rem', color: '#166534', marginBottom: '1rem' }}>
            Save the current state of all bookings & settings. You can restore to this point later.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <input 
              placeholder="e.g. Before cleanup" 
              value={snapshotLabel} 
              onChange={e => setSnapshotLabel(e.target.value)} 
              style={{ flex: 1 }}
            />
            <button 
              onClick={handleCreateSnapshot} 
              disabled={isSaving}
              className="btn-primary" 
              style={{ background: '#22c55e', borderColor: '#22c55e', whiteSpace: 'nowrap', width: 'auto', minWidth: '120px' }}
            >
              {isSaving ? <RefreshCw className="animate-spin" size={18} /> : <Save size={18} />}
              {isSaving ? ' Saving...' : ' Save'}
            </button>
          </div>
        </div>

        {/* Snapshots List */}
        {snapshots.length > 0 ? (
          <div style={{ marginTop: '1.5rem' }}>
            <h4 style={{ marginBottom: '1rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={16} /> Saved Restore Points ({snapshots.length})
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {snapshots.map(snap => (
                <div key={snap.id} className="card-clean" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: '0.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{snap.label}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {formatDate(snap.timestamp)} · {snap.bookingCount} bookings · {snap.bagiCount} services · {snap.addonCount} add-ons
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                    <button 
                      onClick={() => {
                        if (window.confirm(`⚠️ Restore to "${snap.label}"?\n\nThis will REPLACE all current bookings and settings with this saved version.`)) {
                          restoreSnapshot(snap.id);
                        }
                      }}
                      style={{
                        background: 'var(--accent-color)', border: 'none', borderRadius: 12,
                        padding: '0.6rem 1rem', color: '#fff', fontWeight: 700, fontSize: '0.85rem',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem'
                      }}
                    >
                      <RotateCcw size={14} /> Restore
                    </button>
                    <button 
                      onClick={() => {
                        if (window.confirm(`Delete restore point "${snap.label}"?`)) {
                          deleteSnapshot(snap.id);
                        }
                      }}
                      style={{
                        background: 'none', border: '2px solid var(--border-color)', borderRadius: 12,
                        padding: '0.6rem 0.75rem', color: 'var(--error-color)', cursor: 'pointer',
                        display: 'flex', alignItems: 'center'
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '1rem', fontSize: '0.9rem' }}>
            No restore points yet. Create one above to save your current state.
          </p>
        )}
      </section>

      {/* ══════ LOCAL FILE BACKUP (secondary) ══════ */}
      <section style={{ marginTop: '3rem' }}>
        <h3 style={{ borderBottom: '2px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.5rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem' }}>
          <Download size={18} /> Local File Backup
        </h3>
        <div className="card-clean" style={{ background: '#f8fafc' }}>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Export data as a JSON file, or import from a saved file.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <button onClick={() => exportLocalBackup()} className="btn-secondary" style={{ width: '100%', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              <Download size={16} /> Export JSON
            </button>
            <div style={{ position: 'relative' }}>
              <input type="file" accept=".json" onChange={handleRestoreLocal} style={{ display: 'none' }} id="restore-local-upload" />
              <label htmlFor="restore-local-upload" className="btn-secondary" style={{ width: '100%', textAlign: 'center', display: 'block', cursor: 'pointer' }}>Import JSON</label>
            </div>
          </div>
        </div>
      </section>

      {/* Account Section */}
      <section style={{ marginTop: '4rem', paddingTop: '2rem', borderTop: '2px dashed var(--border-color)' }}>
        <div className="card-clean" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff5f5' }}>
          <div>
            <h4 style={{ margin: 0 }}>Account Session</h4>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Logged in as <strong>{user?.email}</strong>
            </p>
          </div>
          <button 
            onClick={logout}
            className="btn-primary"
            style={{ background: 'var(--error-color)', borderColor: 'var(--error-color)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </section>
    </div>
  );
};
