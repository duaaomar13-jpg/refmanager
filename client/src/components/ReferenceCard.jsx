import React, { useState } from 'react';
import {
  FileText, Quote, Highlighter, Trash2, MoreVertical,
  ChevronDown, ChevronUp, StickyNote, Tag, BookMarked, Edit3, Check, X
} from 'lucide-react';

export default function ReferenceCard({
  ref: reference, onOpenPDF, onCite, onDelete, libraries, onAssignLibrary, onSaveNote, onUpdateRef,
}) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [libMenuOpen, setLibMenuOpen] = useState(false);

  function startEdit() {
    setEditForm({ ...reference, tags: (reference.tags || []).join(', ') });
    setEditMode(true);
    setMenuOpen(false);
  }

  async function saveEdit() {
    await onUpdateRef(reference.id, { ...editForm, tags: editForm.tags });
    setEditMode(false);
  }

  function setF(k, v) { setEditForm(p => ({ ...p, [k]: v })); }

  const authors = reference.authors || '';
  const year = reference.year || '';
  const title = reference.title || 'Untitled';
  const hasPDF = !!reference.filename;

  return (
    <div className="card" style={{ marginBottom: 10, transition: 'box-shadow 0.15s' }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = 'var(--shadow)'}
    >
      {/* Main row */}
      <div style={{ padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        {/* PDF icon */}
        <div onClick={() => hasPDF && onOpenPDF(reference)} style={{
          width: 40, height: 48, borderRadius: 8, flexShrink: 0, cursor: hasPDF ? 'pointer' : 'default',
          background: hasPDF ? 'var(--accent-light)' : 'var(--surface2)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          border: '1.5px solid', borderColor: hasPDF ? '#93c5fd' : 'var(--border)',
          transition: 'all 0.15s',
        }}>
          <FileText size={18} color={hasPDF ? 'var(--accent)' : 'var(--text-light)'} />
          {hasPDF && <span style={{ fontSize: 8, color: 'var(--accent)', fontWeight: 700, marginTop: 2 }}>PDF</span>}
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {editMode ? (
            <EditForm form={editForm} setF={setF} onSave={saveEdit} onCancel={() => setEditMode(false)} />
          ) : (
            <>
              <div style={{ fontWeight: 600, fontSize: 15, lineHeight: 1.4, color: 'var(--text)', marginBottom: 3 }}
                title={title}>
                {title}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {authors && <span>{authors.split(';')[0].trim()}{authors.includes(';') ? ' et al.' : ''}</span>}
                {year && <span style={{ color: 'var(--accent)', fontWeight: 500 }}>{year}</span>}
                {reference.journal && <span style={{ fontStyle: 'italic' }}>{reference.journal}</span>}
              </div>
              {reference.doi && (
                <div style={{ fontSize: 12, color: 'var(--text-light)' }}>DOI: {reference.doi}</div>
              )}
              {/* Tags */}
              {reference.tags?.length > 0 && (
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                  {reference.tags.map(t => (
                    <span key={t} className="tag tag-muted" style={{ fontSize: 11 }}>
                      <Tag size={9} /> {t}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Actions */}
        {!editMode && (
          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
            {hasPDF && (
              <button className="btn btn-ghost btn-icon btn-sm" title="Open PDF" onClick={() => onOpenPDF(reference)}>
                <Highlighter size={15} />
              </button>
            )}
            <button className="btn btn-ghost btn-icon btn-sm" title="Cite" onClick={() => onCite(reference)}>
              <Quote size={15} />
            </button>
            <div style={{ position: 'relative' }}>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setMenuOpen(p => !p)}>
                <MoreVertical size={15} />
              </button>
              {menuOpen && (
                <>
                  <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setMenuOpen(false)} />
                  <div className="ctx-menu" style={{ position: 'absolute', right: 0, top: '100%', zIndex: 50 }}>
                    <div className="ctx-item" onClick={startEdit}>
                      <Edit3 size={13} /> Edit details
                    </div>
                    <div className="ctx-item" onClick={() => { setLibMenuOpen(true); setMenuOpen(false); }}>
                      <BookMarked size={13} /> Add to library
                    </div>
                    <div className="divider" />
                    <div className="ctx-item danger" onClick={() => { setMenuOpen(false); onDelete(reference.id); }}>
                      <Trash2 size={13} /> Delete
                    </div>
                  </div>
                </>
              )}
            </div>
            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setExpanded(p => !p)}>
              {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          </div>
        )}
      </div>

      {/* Library assignment menu */}
      {libMenuOpen && libraries.length > 0 && (
        <div style={{ padding: '8px 16px 12px', borderTop: '1px solid var(--border)', background: 'var(--bg)' }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6, fontWeight: 500 }}>Add to library:</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {libraries.map(lib => (
              <button key={lib.id} className="btn btn-secondary btn-sm"
                onClick={() => { onAssignLibrary(reference.id, lib.id); setLibMenuOpen(false); }}>
                {lib.name}
              </button>
            ))}
            <button className="btn btn-ghost btn-sm" onClick={() => setLibMenuOpen(false)}>
              <X size={12} /> Cancel
            </button>
          </div>
        </div>
      )}

      {/* Expanded panel: notes */}
      {expanded && !editMode && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '12px 16px', background: 'var(--bg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <StickyNote size={14} color="var(--accent)" />
            <span style={{ fontSize: 13, fontWeight: 600 }}>Reference Notes</span>
          </div>
          {editingNote ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <textarea
                className="input"
                value={noteText}
                onChange={e => setNoteText(e.target.value)}
                placeholder="Add a note about this reference…"
                style={{ minHeight: 70, fontSize: 13 }}
                autoFocus
              />
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn btn-primary btn-sm"
                  onClick={() => { onSaveNote(reference.id, noteText); setNoteText(''); setEditingNote(false); }}>
                  <Check size={13} /> Save
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditingNote(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <button className="btn btn-ghost btn-sm" onClick={() => setEditingNote(true)}>
              <StickyNote size={13} /> Add note
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function EditForm({ form, setF, onSave, onCancel }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <input className="input" style={{ fontSize: 14, fontWeight: 600 }}
        value={form.title || ''} onChange={e => setF('title', e.target.value)} placeholder="Title" />
      <input className="input" style={{ fontSize: 13 }}
        value={form.authors || ''} onChange={e => setF('authors', e.target.value)} placeholder="Authors (semicolon-separated)" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
        <input className="input" style={{ fontSize: 13 }}
          value={form.year || ''} onChange={e => setF('year', e.target.value)} placeholder="Year" type="number" />
        <input className="input" style={{ fontSize: 13 }}
          value={form.journal || ''} onChange={e => setF('journal', e.target.value)} placeholder="Journal" />
        <input className="input" style={{ fontSize: 13 }}
          value={form.doi || ''} onChange={e => setF('doi', e.target.value)} placeholder="DOI" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
        <input className="input" style={{ fontSize: 13 }}
          value={form.volume || ''} onChange={e => setF('volume', e.target.value)} placeholder="Volume" />
        <input className="input" style={{ fontSize: 13 }}
          value={form.issue || ''} onChange={e => setF('issue', e.target.value)} placeholder="Issue" />
        <input className="input" style={{ fontSize: 13 }}
          value={form.pages || ''} onChange={e => setF('pages', e.target.value)} placeholder="Pages" />
      </div>
      <input className="input" style={{ fontSize: 13 }}
        value={form.publisher || ''} onChange={e => setF('publisher', e.target.value)} placeholder="Publisher" />
      <input className="input" style={{ fontSize: 13 }}
        value={form.tags || ''} onChange={e => setF('tags', e.target.value)} placeholder="Tags (comma-separated)" />
      <div style={{ display: 'flex', gap: 6 }}>
        <button className="btn btn-primary btn-sm" onClick={onSave}><Check size={13} /> Save</button>
        <button className="btn btn-ghost btn-sm" onClick={onCancel}><X size={13} /> Cancel</button>
      </div>
    </div>
  );
}
