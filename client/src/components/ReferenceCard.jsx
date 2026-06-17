import React, { useState, useEffect } from 'react';
import {
  FileText, Quote, Highlighter, Trash2, MoreVertical,
  ChevronDown, ChevronUp, StickyNote, Tag, BookMarked,
  Edit3, Check, X, BookOpen, Bookmark,
} from 'lucide-react';

const API = '/api';

const CHAPTER_PRESETS = [
  'Chapter 1', 'Chapter 2', 'Chapter 3', 'Chapter 4', 'Chapter 5',
  'Introduction', 'Literature Review', 'Theoretical Framework',
  'Methodology', 'Results', 'Discussion', 'Conclusion', 'Background', 'Analysis',
];

export default function ReferenceCard({
  reference, onOpenPDF, onCite, onDelete, libraries, onAssignLibrary, onUpdateRef,
}) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [libMenuOpen, setLibMenuOpen] = useState(false);

  // Expanded-panel state
  const [highlights, setHighlights] = useState([]);
  const [notes, setNotes] = useState([]);
  const [hlLoaded, setHlLoaded] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [chapterInput, setChapterInput] = useState('');
  const [showChapterInput, setShowChapterInput] = useState(false);

  // Load highlights+notes when expanded
  useEffect(() => {
    if (!expanded || hlLoaded) return;
    Promise.all([
      fetch(`${API}/highlights/reference/${reference.id}`).then(r => r.json()),
      fetch(`${API}/notes/reference/${reference.id}`).then(r => r.json()),
    ]).then(([hl, n]) => {
      setHighlights(Array.isArray(hl) ? hl : []);
      setNotes(Array.isArray(n) ? n : []);
      setHlLoaded(true);
    }).catch(() => setHlLoaded(true));
  }, [expanded, hlLoaded, reference.id]);

  // Group highlights by page
  const highlightsByPage = highlights.reduce((acc, h) => {
    const pg = h.page_number;
    if (!acc[pg]) acc[pg] = [];
    acc[pg].push(h);
    return acc;
  }, {});

  // Current chapters = tags starting with chapter-like words
  const chapters = (reference.tags || []).filter(t =>
    CHAPTER_PRESETS.some(p => p.toLowerCase() === t.toLowerCase()) ||
    /^chapter\s+\d+$/i.test(t)
  );
  const otherTags = (reference.tags || []).filter(t => !chapters.includes(t));

  async function addChapter(ch) {
    if (!ch.trim()) return;
    const newTags = [...new Set([...(reference.tags || []), ch.trim()])];
    await onUpdateRef(reference.id, { ...reference, tags: newTags });
    setChapterInput('');
    setShowChapterInput(false);
  }

  async function removeChapter(ch) {
    const newTags = (reference.tags || []).filter(t => t !== ch);
    await onUpdateRef(reference.id, { ...reference, tags: newTags });
  }

  async function saveNote() {
    if (!noteText.trim()) return;
    setSavingNote(true);
    await fetch(`${API}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference_id: reference.id, content: noteText }),
    });
    const fresh = await fetch(`${API}/notes/reference/${reference.id}`).then(r => r.json());
    setNotes(Array.isArray(fresh) ? fresh : []);
    setNoteText('');
    setSavingNote(false);
  }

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

  // Pages that have highlights
  const highlightedPages = [...new Set(highlights.map(h => h.page_number))].sort((a, b) => a - b);

  return (
    <div className="card" style={{ marginBottom: 10, transition: 'box-shadow 0.15s' }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = 'var(--shadow)'}
    >
      {/* Main row */}
      <div style={{ padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        {/* PDF icon */}
        <div onClick={() => hasPDF && onOpenPDF(reference)} title={hasPDF ? 'Open PDF' : 'No PDF attached'} style={{
          width: 40, height: 48, borderRadius: 8, flexShrink: 0, cursor: hasPDF ? 'pointer' : 'default',
          background: hasPDF ? 'var(--accent-light)' : 'var(--surface2)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          border: '1.5px solid', borderColor: hasPDF ? '#93c5fd' : 'var(--border)',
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
              <div
                style={{ fontWeight: 600, fontSize: 15, lineHeight: 1.4, color: 'var(--text)', marginBottom: 3, cursor: 'pointer' }}
                onClick={() => { setExpanded(p => !p); }}
                title="Click to view details"
              >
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
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 5 }}>
                {/* Chapter chips */}
                {chapters.map(ch => (
                  <span key={ch} style={{
                    display: 'inline-flex', alignItems: 'center', gap: 3,
                    fontSize: 11, padding: '2px 8px', borderRadius: 20,
                    background: '#e0e7ff', color: '#3730a3', fontWeight: 600, border: '1px solid #c7d2fe',
                  }}>
                    <BookOpen size={9} /> {ch}
                  </span>
                ))}
                {/* Other tags */}
                {otherTags.map(t => (
                  <span key={t} className="tag tag-muted" style={{ fontSize: 11 }}>
                    <Tag size={9} /> {t}
                  </span>
                ))}
                {/* Highlight page badges */}
                {expanded && highlightedPages.map(pg => (
                  <span key={pg} style={{
                    display: 'inline-flex', alignItems: 'center', gap: 3,
                    fontSize: 11, padding: '2px 7px', borderRadius: 20,
                    background: '#fef9c3', color: '#854d0e', fontWeight: 500, border: '1px solid #fde68a',
                  }}>
                    <Highlighter size={9} /> p.{pg}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Actions */}
        {!editMode && (
          <div style={{ display: 'flex', gap: 4, flexShrink: 0, alignItems: 'center' }}>
            {hasPDF && (
              <button className="btn btn-ghost btn-icon btn-sm" title="Open PDF & Highlight" onClick={() => onOpenPDF(reference)}>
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
                    <div className="ctx-item" onClick={startEdit}><Edit3 size={13} /> Edit details</div>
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
            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setExpanded(p => !p)} title="Expand details">
              {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          </div>
        )}
      </div>

      {/* Library assignment */}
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
            <button className="btn btn-ghost btn-sm" onClick={() => setLibMenuOpen(false)}><X size={12} /> Cancel</button>
          </div>
        </div>
      )}

      {/* EXPANDED PANEL */}
      {expanded && !editMode && (
        <div style={{ borderTop: '1px solid var(--border)', background: 'var(--bg)' }}>

          {/* Full metadata */}
          <div style={{ padding: '14px 16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 20px' }}>
            <MetaRow label="Title" value={reference.title} />
            <MetaRow label="Authors" value={reference.authors} />
            <MetaRow label="Year" value={reference.year} />
            <MetaRow label="Journal" value={reference.journal} />
            <MetaRow label="Volume" value={reference.volume} />
            <MetaRow label="Issue" value={reference.issue} />
            <MetaRow label="Pages" value={reference.pages} />
            <MetaRow label="Publisher" value={reference.publisher} />
            {reference.doi && (
              <div style={{ gridColumn: '1 / -1' }}>
                <MetaRow label="DOI" value={reference.doi} />
              </div>
            )}
            {reference.url && (
              <div style={{ gridColumn: '1 / -1' }}>
                <MetaRow label="URL" value={reference.url} link />
              </div>
            )}
          </div>

          {/* Chapter Chooser */}
          <div style={{ padding: '0 16px 14px', borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <BookOpen size={13} color="#3730a3" />
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Chapter Assignment</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
              {chapters.map(ch => (
                <span key={ch} style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  fontSize: 12, padding: '3px 10px', borderRadius: 20,
                  background: '#e0e7ff', color: '#3730a3', fontWeight: 600, border: '1px solid #c7d2fe',
                }}>
                  {ch}
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#6366f1', lineHeight: 1 }}
                    onClick={() => removeChapter(ch)}>
                    <X size={10} />
                  </button>
                </span>
              ))}
              {chapters.length === 0 && (
                <span style={{ fontSize: 12, color: 'var(--text-light)' }}>No chapters assigned yet</span>
              )}
            </div>

            {/* Preset dropdown */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
              {CHAPTER_PRESETS.filter(p => !chapters.includes(p)).slice(0, 8).map(p => (
                <button key={p} className="btn btn-ghost btn-sm"
                  style={{ fontSize: 11, border: '1px dashed #c7d2fe', color: '#4338ca' }}
                  onClick={() => addChapter(p)}>
                  + {p}
                </button>
              ))}
            </div>

            {showChapterInput ? (
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="input"
                  value={chapterInput}
                  onChange={e => setChapterInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addChapter(chapterInput)}
                  placeholder="Custom chapter name…"
                  style={{ fontSize: 12, flex: 1 }}
                  autoFocus
                />
                <button className="btn btn-primary btn-sm" onClick={() => addChapter(chapterInput)}>Add</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowChapterInput(false)}><X size={12} /></button>
              </div>
            ) : (
              <button className="btn btn-ghost btn-sm" style={{ fontSize: 11 }} onClick={() => setShowChapterInput(true)}>
                + Custom chapter
              </button>
            )}
          </div>

          {/* Highlights list */}
          {hlLoaded && Object.keys(highlightsByPage).length > 0 && (
            <div style={{ padding: '0 16px 14px', borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Highlighter size={13} color="#92400e" />
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Highlights</span>
              </div>
              {Object.entries(highlightsByPage).sort(([a], [b]) => a - b).map(([pg, hl]) => (
                <div key={pg} style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-light)', fontWeight: 600, marginBottom: 4 }}>PAGE {pg}</div>
                  {hl.map(h => (
                    <div key={h.id} style={{
                      background: h.color, borderRadius: 6, padding: '5px 8px', fontSize: 12,
                      marginBottom: 4, color: '#1f2937',
                    }}>
                      "{h.text.slice(0, 120)}{h.text.length > 120 ? '…' : ''}"
                      {h.notes?.length > 0 && (
                        <div style={{ fontSize: 11, marginTop: 3, color: 'rgba(0,0,0,0.6)' }}>
                          Note: {h.notes[0].content}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {/* Notes section — always visible */}
          <div style={{ padding: '0 16px 14px', borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <StickyNote size={13} color="var(--accent)" />
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Notes</span>
            </div>

            {/* Existing notes */}
            {notes.filter(n => !n.highlight_id).map(n => (
              <div key={n.id} style={{
                background: 'var(--surface2)', borderRadius: 6, padding: '6px 10px',
                fontSize: 13, marginBottom: 6, color: 'var(--text)',
                borderLeft: '3px solid var(--accent)',
              }}>
                {n.content}
              </div>
            ))}

            {/* Add note */}
            <textarea
              className="input"
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              placeholder="Add a note about this reference…"
              style={{ minHeight: 60, fontSize: 13, resize: 'vertical', width: '100%', boxSizing: 'border-box' }}
            />
            <button
              className="btn btn-primary btn-sm"
              style={{ marginTop: 6 }}
              onClick={saveNote}
              disabled={savingNote || !noteText.trim()}
            >
              {savingNote ? 'Saving…' : <><Check size={13} /> Save note</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MetaRow({ label, value, link }) {
  if (!value) return null;
  return (
    <div style={{ fontSize: 12 }}>
      <span style={{ color: 'var(--text-light)', fontWeight: 500 }}>{label}: </span>
      {link ? (
        <a href={value} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>{value}</a>
      ) : (
        <span style={{ color: 'var(--text)' }}>{value}</span>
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
        value={form.authors || ''} onChange={e => setF('authors', e.target.value)} placeholder="Authors (semicolons)" />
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
