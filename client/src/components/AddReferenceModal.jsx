import React, { useState, useRef } from 'react';
import { Upload, X, FileText, Loader } from 'lucide-react';

const API = '/api';

export default function AddReferenceModal({ onClose, onAdded, libraries }) {
  const [step, setStep] = useState('form'); // 'form' | 'loading'
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    title: '', authors: '', year: '', journal: '', volume: '',
    issue: '', pages: '', doi: '', url: '', publisher: '', tags: '',
  });
  const [selectedLibs, setSelectedLibs] = useState([]);
  const fileRef = useRef();

  function handleFile(f) {
    if (!f || f.type !== 'application/pdf') return;
    setFile(f);
  }

  function set(k, v) { setForm(p => ({ ...p, [k]: v })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setStep('loading');
    try {
      const fd = new FormData();
      if (file) fd.append('pdf', file);
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });

      const res = await fetch(`${API}/references`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error(await res.text());
      const ref = await res.json();

      // Add to selected libraries
      await Promise.all(selectedLibs.map(lid =>
        fetch(`${API}/libraries/${lid}/references/${ref.id}`, { method: 'PUT' })
      ));

      onAdded(ref);
    } catch (err) {
      alert('Error: ' + err.message);
      setStep('form');
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 620 }}>
        <div className="modal-header">
          <span className="modal-title">Add Reference</span>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        {step === 'loading' ? (
          <div style={{ padding: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <div className="spinner" style={{ width: 36, height: 36 }} />
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Uploading and extracting metadata…</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {/* PDF Upload */}
              <div
                className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
                onClick={() => fileRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
                style={{ padding: '20px 16px' }}
              >
                <input ref={fileRef} type="file" accept="application/pdf" style={{ display: 'none' }}
                  onChange={e => handleFile(e.target.files[0])} />
                {file ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', color: 'var(--accent)' }}>
                    <FileText size={20} />
                    <span style={{ fontSize: 14, fontWeight: 500 }}>{file.name}</span>
                    <button type="button" className="btn btn-ghost btn-icon" style={{ padding: 2 }}
                      onClick={e => { e.stopPropagation(); setFile(null); }}>
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload size={28} style={{ margin: '0 auto 8px' }} />
                    <p style={{ fontSize: 14, fontWeight: 500 }}>Drop PDF here or click to browse</p>
                    <p style={{ fontSize: 12, marginTop: 4 }}>Metadata will be auto-extracted</p>
                  </>
                )}
              </div>

              <div style={{ fontSize: 12, textAlign: 'center', color: 'var(--text-muted)' }}>— or enter details manually —</div>

              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="input" value={form.title} onChange={e => set('title', e.target.value)}
                  placeholder="Paper / book title" required={!file} />
              </div>

              <div className="form-group">
                <label className="form-label">Authors (separate multiple with semicolons)</label>
                <input className="input" value={form.authors} onChange={e => set('authors', e.target.value)}
                  placeholder="Smith, John; Doe, Jane" />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <input className="input" type="number" value={form.year} onChange={e => set('year', e.target.value)}
                    placeholder="2024" min="1000" max="2099" />
                </div>
                <div className="form-group">
                  <label className="form-label">Journal / Source</label>
                  <input className="input" value={form.journal} onChange={e => set('journal', e.target.value)}
                    placeholder="Nature, Science…" />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Volume</label>
                  <input className="input" value={form.volume} onChange={e => set('volume', e.target.value)} placeholder="12" />
                </div>
                <div className="form-group">
                  <label className="form-label">Issue</label>
                  <input className="input" value={form.issue} onChange={e => set('issue', e.target.value)} placeholder="3" />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Pages</label>
                  <input className="input" value={form.pages} onChange={e => set('pages', e.target.value)} placeholder="100–115" />
                </div>
                <div className="form-group">
                  <label className="form-label">DOI</label>
                  <input className="input" value={form.doi} onChange={e => set('doi', e.target.value)} placeholder="10.xxxx/…" />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Publisher</label>
                <input className="input" value={form.publisher} onChange={e => set('publisher', e.target.value)} placeholder="Springer, Elsevier…" />
              </div>

              <div className="form-group">
                <label className="form-label">Chapter tags (comma-separated)</label>
                <input className="input" value={form.tags} onChange={e => set('tags', e.target.value)}
                  placeholder="Chapter 2, Methodology, Literature Review" />
              </div>

              {libraries.length > 0 && (
                <div className="form-group">
                  <label className="form-label">Add to libraries</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {libraries.map(lib => (
                      <button
                        key={lib.id} type="button"
                        onClick={() => setSelectedLibs(p => p.includes(lib.id) ? p.filter(x => x !== lib.id) : [...p, lib.id])}
                        className={selectedLibs.includes(lib.id) ? 'btn btn-secondary btn-sm' : 'btn btn-ghost btn-sm'}
                        style={{ border: '1.5px solid var(--border)' }}
                      >
                        {lib.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary">
                <Upload size={15} /> Add Reference
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
