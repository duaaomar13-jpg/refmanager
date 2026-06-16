import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Quote } from 'lucide-react';

const STYLES = ['APA7', 'Harvard', 'MLA9', 'IEEE'];

export default function CitationModal({ reference, onClose }) {
  const [style, setStyle] = useState('APA7');
  const [citation, setCitation] = useState(null);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    fetch(`/api/references/${reference.id}/citation?style=${style}`)
      .then(r => r.json())
      .then(setCitation);
  }, [reference.id, style]);

  function copy(text, key) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 1800);
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 600 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Quote size={20} color="var(--accent)" />
            <span className="modal-title">Cite Reference</span>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="modal-body">
          <div style={{ fontWeight: 500, fontSize: 14, color: 'var(--text-muted)', marginBottom: 2 }}>
            {reference.title || 'Untitled'}
          </div>

          {/* Style selector */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {STYLES.map(s => (
              <button
                key={s}
                onClick={() => setStyle(s)}
                className={style === s ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
                style={{ border: '1.5px solid var(--border)' }}
              >
                {s}
              </button>
            ))}
          </div>

          {citation ? (
            <>
              <CitationBlock
                label="Full Reference"
                text={citation.reference}
                onCopy={() => copy(citation.reference, 'ref')}
                copied={copied === 'ref'}
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <CitationBlock
                  label="Integral in-text"
                  sublabel="e.g. Smith (2020) found…"
                  text={citation.integral}
                  onCopy={() => copy(citation.integral, 'int')}
                  copied={copied === 'int'}
                  mono
                />
                <CitationBlock
                  label="Non-integral in-text"
                  sublabel="e.g. …was found (Smith, 2020)"
                  text={citation.nonIntegral}
                  onCopy={() => copy(citation.nonIntegral, 'non')}
                  copied={copied === 'non'}
                  mono
                />
              </div>

              {style === 'IEEE' && (
                <div style={{ padding: '10px 14px', background: 'var(--accent-light)', borderRadius: 8, fontSize: 13, color: 'var(--accent)' }}>
                  IEEE uses numbered citations [n]. Replace "n" with the actual citation number in your reference list.
                </div>
              )}
            </>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
              <div className="spinner" />
            </div>
          )}
        </div>

        <div className="modal-footer">
          {citation && (
            <button className="btn btn-primary" onClick={() => copy(citation.reference, 'all')}>
              {copied === 'all' ? <><Check size={15} /> Copied!</> : <><Copy size={15} /> Copy Full Reference</>}
            </button>
          )}
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function CitationBlock({ label, sublabel, text, onCopy, copied, mono }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <div>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
          {sublabel && <span style={{ fontSize: 11, color: 'var(--text-light)', marginLeft: 6 }}>{sublabel}</span>}
        </div>
        <button className="btn btn-ghost btn-icon btn-sm" onClick={onCopy} title="Copy">
          {copied ? <Check size={13} color="var(--success)" /> : <Copy size={13} />}
        </button>
      </div>
      <div style={{
        background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8,
        padding: '10px 12px', fontSize: mono ? 13 : 14, lineHeight: 1.6,
        fontFamily: mono ? 'monospace' : 'inherit', color: 'var(--text)',
        whiteSpace: 'pre-wrap', wordBreak: 'break-word',
      }}>
        {text}
      </div>
    </div>
  );
}
