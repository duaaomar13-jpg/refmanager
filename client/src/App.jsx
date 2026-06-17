import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, X } from 'lucide-react';
import Sidebar from './components/Sidebar.jsx';
import ReferenceCard from './components/ReferenceCard.jsx';
import AddReferenceModal from './components/AddReferenceModal.jsx';
import CitationModal from './components/CitationModal.jsx';
import PDFViewer from './components/PDFViewer.jsx';
import { useToast } from './hooks/useToast.js';

const API = '/api';

export default function App() {
  const [refs, setRefs] = useState([]);
  const [libraries, setLibraries] = useState([]);
  const [selectedLib, setSelectedLib] = useState(null);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [citeRef, setCiteRef] = useState(null);
  const [pdfRef, setPdfRef] = useState(null);
  const [highlights, setHighlights] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const { toast, showToast } = useToast();

  // Load references
  const loadRefs = useCallback(async () => {
    const url = selectedLib ? `${API}/references?library=${selectedLib}` : `${API}/references`;
    const res = await fetch(url);
    const data = await res.json();
    setRefs(data);
    setLoading(false);
  }, [selectedLib]);

  const loadLibraries = useCallback(async () => {
    const res = await fetch(`${API}/libraries`);
    setLibraries(await res.json());
  }, []);

  useEffect(() => { loadRefs(); }, [loadRefs]);
  useEffect(() => { loadLibraries(); }, [loadLibraries]);

  // Load highlights when PDF opens
  useEffect(() => {
    if (!pdfRef) { setHighlights([]); return; }
    fetch(`${API}/highlights/reference/${pdfRef.id}`)
      .then(r => r.json()).then(setHighlights);
  }, [pdfRef]);

  async function handleAddRef(ref) {
    setRefs(p => [ref, ...p]);
    setShowAdd(false);
    await loadLibraries();
    showToast('Reference added!', 'success');
  }

  async function handleDelete(id) {
    if (!confirm('Delete this reference and all its highlights/notes?')) return;
    await fetch(`${API}/references/${id}`, { method: 'DELETE' });
    setRefs(p => p.filter(r => r.id !== id));
    showToast('Reference deleted');
  }

  async function handleUpdateRef(id, form) {
    const res = await fetch(`${API}/references/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        year: form.year ? parseInt(form.year) : null,
        tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      }),
    });
    const updated = await res.json();
    setRefs(p => p.map(r => r.id === id ? { ...r, ...updated } : r));
    showToast('Saved!', 'success');
  }

  async function handleCreateLib(name) {
    const res = await fetch(`${API}/libraries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const lib = await res.json();
    setLibraries(p => [...p, lib]);
    showToast(`Library "${name}" created`, 'success');
  }

  async function handleDeleteLib(id) {
    if (!confirm('Delete this library? References will not be deleted.')) return;
    await fetch(`${API}/libraries/${id}`, { method: 'DELETE' });
    setLibraries(p => p.filter(l => l.id !== id));
    if (selectedLib === id) setSelectedLib(null);
    showToast('Library deleted');
  }

  async function handleAssignLibrary(refId, libId) {
    await fetch(`${API}/libraries/${libId}/references/${refId}`, { method: 'PUT' });
    await loadLibraries();
    showToast('Added to library', 'success');
  }

  async function handleSaveNote(refId, content) {
    if (!content.trim()) return;
    await fetch(`${API}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference_id: refId, content }),
    });
    showToast('Note saved', 'success');
  }

  async function handleAddHighlight({ reference_id, text, page_number, color, note }) {
    const res = await fetch(`${API}/highlights`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference_id, text, page_number, color }),
    });
    const hl = await res.json();
    if (note) {
      await fetch(`${API}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference_id, highlight_id: hl.id, content: note }),
      });
      hl.notes = [{ content: note }];
    }
    setHighlights(p => [...p, hl]);
    showToast('Highlight saved!', 'success');
  }

  async function handleDeleteHighlight(id) {
    await fetch(`${API}/highlights/${id}`, { method: 'DELETE' });
    setHighlights(p => p.filter(h => h.id !== id));
    showToast('Highlight deleted');
  }

  // Filter
  const filtered = refs.filter(r => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (r.title || '').toLowerCase().includes(q) ||
      (r.authors || '').toLowerCase().includes(q) ||
      (r.journal || '').toLowerCase().includes(q) ||
      String(r.year || '').includes(q) ||
      (r.tags || []).some(t => t.toLowerCase().includes(q))
    );
  });

  const refCounts = { total: refs.length };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar
        libraries={libraries}
        selectedLib={selectedLib}
        onSelectLib={setSelectedLib}
        onCreateLib={handleCreateLib}
        onDeleteLib={handleDeleteLib}
        refCounts={refCounts}
      />

      {/* Main panel */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Header */}
        <div style={{
          background: 'var(--surface)', borderBottom: '1px solid var(--border)',
          padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0,
        }}>
          <h1 style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)', marginRight: 4 }}>
            {selectedLib ? libraries.find(l => l.id === selectedLib)?.name || 'Library' : 'All References'}
          </h1>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{filtered.length} reference{filtered.length !== 1 ? 's' : ''}</span>

          {/* Search */}
          <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
            <input
              className="input"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search title, author, tag…"
              style={{ paddingLeft: 32, paddingRight: search ? 32 : 14, fontSize: 13 }}
            />
            {search && (
              <button className="btn btn-ghost btn-icon" style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', padding: 2 }}
                onClick={() => setSearch('')}>
                <X size={13} />
              </button>
            )}
          </div>

          <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)} style={{ marginLeft: 'auto' }}>
            <Plus size={15} /> Add Reference
          </button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: '16px 20px' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
              <div className="spinner" style={{ width: 28, height: 28 }} />
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="8" y="4" width="40" height="52" rx="4" fill="#e8f0fe" stroke="#1a73e8" strokeWidth="2"/>
                <rect x="16" y="16" width="24" height="3" rx="1.5" fill="#1a73e8" opacity="0.4"/>
                <rect x="16" y="23" width="20" height="3" rx="1.5" fill="#1a73e8" opacity="0.3"/>
                <rect x="16" y="30" width="16" height="3" rx="1.5" fill="#1a73e8" opacity="0.2"/>
              </svg>
              <h3>{search ? 'No matches found' : 'No references yet'}</h3>
              <p>{search ? `No references match "${search}"` : 'Add your first reference to get started.'}</p>
              {!search && (
                <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
                  <Plus size={15} /> Add Reference
                </button>
              )}
            </div>
          ) : (
            filtered.map(r => (
              <ReferenceCard
                key={r.id}
                reference={r}
                onOpenPDF={setPdfRef}
                onCite={setCiteRef}
                onDelete={handleDelete}
                libraries={libraries}
                onAssignLibrary={handleAssignLibrary}
                onSaveNote={handleSaveNote}
                onUpdateRef={handleUpdateRef}
              />
            ))
          )}
        </div>
      </div>

      {/* PDF Viewer overlay */}
      {pdfRef && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 800,
          display: 'flex', flexDirection: 'column',
          background: '#525659',
        }}>
          <PDFViewer
            referenceId={pdfRef.id}
            highlights={highlights}
            onAddHighlight={handleAddHighlight}
            onDeleteHighlight={handleDeleteHighlight}
            onClose={() => setPdfRef(null)}
          />
        </div>
      )}

      {showAdd && (
        <AddReferenceModal
          onClose={() => setShowAdd(false)}
          onAdded={handleAddRef}
          libraries={libraries}
        />
      )}

      {citeRef && (
        <CitationModal
          reference={citeRef}
          onClose={() => setCiteRef(null)}
        />
      )}

      {toast && (
        <div className={`toast ${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}
