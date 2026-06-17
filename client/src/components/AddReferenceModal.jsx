import React, { useState, useRef } from 'react';
import { Upload, X, FileText, Loader, CheckCircle } from 'lucide-react';

const API = '/api';

const EMPTY_FORM = {
  title: '', authors: '', year: '', journal: '', volume: '',
  issue: '', pages: '', doi: '', url: '', publisher: '', tags: '',
};

export default function AddReferenceModal({ onClose, onAdded, libraries }) {
  const [step, setStep] = useState('form'); // 'form' | 'extracting' | 'saving'
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState(null);
  const [extracted, setExtracted] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedLibs, setSelectedLibs] = useState([]);
  const fileRef = useRef();

  function set(k, v) { setForm(p => ({ ...p, [k]: v })); }

  async function handleFile(f) {
    if (!f || f.type !== 'application/pdf') return;
    setFile(f);
    setExtracted(false);
    setStep('extracting');
    try {
      const fd = new FormData();
      fd.append('pdf', f);
      const res = await fetch(`${API}/references/extract`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('Extract failed');
      const meta = await res.json();
      // Pre-fill only fields that were found
      setForm(prev => ({
        ...prev,
        title: meta.title || prev.title,
        authors: meta.authors || prev.authors,
        year: meta.year ? String(meta.year) : prev.year,
        journal: meta.journal || prev.journal,
        doi: meta.doi || prev.doi,
      }));
      setExtracted(true);
    } catch {
      // Extraction failed — user can fill manually
    }
    setStep('form');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setStep('saving');
    try {
      const fd = new FormData();
      if (file) fd.append('pdf', file);
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });

      const res = await fetch(`${API}/references`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error(await res.text());
      const ref = await res.json();

      await Promise.all(selectedLibs.map(lid =>
        fetch(`${API}/libraries/${lid}/references/${ref.id}`, { method: 'PUT' })
      ));

      onAdded(ref);
    } catch (err) {
      alert('Error: ' + err.message);
      setStep('form');
    }
  }

  const saving = step === 'saving';
  const extracting = step === 'extracting';

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 620 }}>
        <div className="modal-header">
          <span className="modal-title">Add Reference</span>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        {saving ? (
          <div style={{ padding: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <div className="spinner" style={{ width: 36, height: 36 }} />
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Saving reference…</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {/* PDF Upload */}
              <div
                className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
                onClick={() => !extracting && fileRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
                style={{ padding: '20px 16px', cursor: extracting ? 'wait' : 'pointer' }}
              >
                <input ref={fileRef} type="file" accept="application/pdf" style={{ display: 'none' }}
                  onChange={e => handleFile(e.target.files[0])} />

                {extracting ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, color: 'var(--accent)' }}>
                    <Loader size={24} className="spin" />
                    <span style={{ fontSize: 14, fontWeight: 500 }}>Reading PDF metadata…</span>
                  </div>
                ) : file ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', color: 'var(--accent)' }}>
                    {extracted ? <CheckCircle size={20} color="var(--success, #16a34a)" /> : <FileText size={20} />}
                    <span style={{ fontSize: 14, fontWeight: 500 }}>{file.name}</span>
                    {extracted && <span style={{ fontSize: 12, color: 'var(--success, #16a34a)', fontWeight: 500 }}>Details auto-filled ✓</span>}
                    <button type="button" className="btn btn-ghost btn-icon" style={{ padding: 2 }}
                      onClick={e => { e.stopPropagation(); setFile(null); setExtracted(false); setForm(EMPTY_FORM); }}>
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload size={28} style={{ margin: '0 auto 8px' }} />
                    <p style={{ fontSize: 14, fontWeight: 500 }}>Drop PDF here or click to browse</p>
                    <p style={{ fontSize: 12, marginTop: 4 }}>Title, authors, year and DOI will be auto-read from the PDF</p>
                  </>
                )}
              </div>

              <div style={{ fontSize: 12, textAlign: 'center', color: 'var(--text-muted)', margin: '0 0 4px' }}>
                Review and edit the extracted details below, or fill in manually:
              </div>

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
              <button type="submit" className="btn btn-primary" disabled={extracting}>
                <Upload size={15} /> Add Reference
              </button>
            </div>
          </form>
        )}
        <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
}
