import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, X, Highlighter, MessageSquare, Trash2 } from 'lucide-react';

const COLORS = [
  { key: '#fef08a', label: 'Yellow' },
  { key: '#bfdbfe', label: 'Blue' },
  { key: '#bbf7d0', label: 'Green' },
  { key: '#fbcfe8', label: 'Pink' },
  { key: '#fed7aa', label: 'Orange' },
];

export default function PDFViewer({ referenceId, highlights = [], onAddHighlight, onDeleteHighlight, onClose }) {
  const canvasRef = useRef();
  const textLayerRef = useRef();
  const containerRef = useRef();
  const pdfRef = useRef(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.4);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectionPopup, setSelectionPopup] = useState(null); // { text, x, y }
  const [selectedColor, setSelectedColor] = useState('#fef08a');
  const [noteInput, setNoteInput] = useState('');
  const [activeHighlight, setActiveHighlight] = useState(null);
  const renderTaskRef = useRef(null);

  // Load PDF.js
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const pdfjsLib = await import('pdfjs-dist');
        // Use the bundled worker via import.meta.url for correct path in any deploy
        const workerUrl = new URL('pdfjs-dist/build/pdf.worker.min.js', import.meta.url);
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl.href;

        const pdf = await pdfjsLib.getDocument(`/api/references/${referenceId}/pdf`).promise;
        if (cancelled) return;
        pdfRef.current = pdf;
        setTotalPages(pdf.numPages);
        setLoading(false);
      } catch (err) {
        if (!cancelled) setError('Failed to load PDF: ' + err.message);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [referenceId]);

  // Render page
  const renderPage = useCallback(async () => {
    if (!pdfRef.current || !canvasRef.current) return;
    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
      renderTaskRef.current = null;
    }

    try {
      const pdfPage = await pdfRef.current.getPage(page);
      const viewport = pdfPage.getViewport({ scale });
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      const task = pdfPage.render({ canvasContext: ctx, viewport });
      renderTaskRef.current = task;
      await task.promise;

      // Text layer
      const textContent = await pdfPage.getTextContent();
      if (textLayerRef.current) {
        textLayerRef.current.innerHTML = '';
        textLayerRef.current.style.width = viewport.width + 'px';
        textLayerRef.current.style.height = viewport.height + 'px';

        const { renderTextLayer } = await import('pdfjs-dist');
        renderTextLayer({
          textContentSource: textContent,
          container: textLayerRef.current,
          viewport,
          textDivs: [],
        });
      }
    } catch (err) {
      if (err.name !== 'RenderingCancelledException') console.error(err);
    }
  }, [page, scale]);

  useEffect(() => {
    if (!loading) renderPage();
  }, [loading, renderPage]);

  // Selection handler
  function handleMouseUp() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) { setSelectionPopup(null); return; }
    const text = sel.toString().trim();
    if (!text) return;
    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const container = containerRef.current.getBoundingClientRect();
    setSelectionPopup({
      text,
      x: rect.left - container.left + rect.width / 2,
      y: rect.top - container.top - 8,
    });
  }

  async function saveHighlight() {
    if (!selectionPopup) return;
    const note = noteInput.trim();
    await onAddHighlight({
      reference_id: referenceId,
      text: selectionPopup.text,
      page_number: page,
      color: selectedColor,
      note,
    });
    window.getSelection()?.removeAllRanges();
    setSelectionPopup(null);
    setNoteInput('');
  }

  const pageHighlights = highlights.filter(h => h.page_number === page);

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100%',
      background: '#525659', position: 'relative',
    }}>
      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px',
        background: '#3c3f41', color: '#e8eaed', flexShrink: 0, flexWrap: 'wrap',
      }}>
        <button className="btn btn-ghost btn-sm" style={{ color: '#e8eaed' }} onClick={onClose}>
          <X size={15} /> Close
        </button>
        <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.2)' }} />

        {/* Page nav */}
        <button className="btn btn-ghost btn-icon" style={{ color: '#e8eaed' }}
          onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}>
          <ChevronLeft size={16} />
        </button>
        <span style={{ fontSize: 13, minWidth: 90, textAlign: 'center' }}>
          Page {page} / {totalPages}
        </span>
        <button className="btn btn-ghost btn-icon" style={{ color: '#e8eaed' }}
          onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
          <ChevronRight size={16} />
        </button>

        <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.2)' }} />

        {/* Zoom */}
        <button className="btn btn-ghost btn-icon" style={{ color: '#e8eaed' }}
          onClick={() => setScale(s => Math.max(0.5, s - 0.2))}>
          <ZoomOut size={16} />
        </button>
        <span style={{ fontSize: 12, minWidth: 44, textAlign: 'center' }}>{Math.round(scale * 100)}%</span>
        <button className="btn btn-ghost btn-icon" style={{ color: '#e8eaed' }}
          onClick={() => setScale(s => Math.min(3, s + 0.2))}>
          <ZoomIn size={16} />
        </button>

        <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.2)' }} />

        {/* Color picker */}
        <Highlighter size={14} color="#e8eaed" />
        {COLORS.map(c => (
          <button key={c.key} title={c.label} onClick={() => setSelectedColor(c.key)}
            style={{
              width: 18, height: 18, borderRadius: '50%', background: c.key, border: 'none',
              cursor: 'pointer', outline: selectedColor === c.key ? '2px solid white' : 'none',
              outlineOffset: 1,
            }} />
        ))}

        <div style={{ marginLeft: 'auto', fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
          Select text to highlight
        </div>
      </div>

      {/* PDF area */}
      <div style={{ flex: 1, overflow: 'auto', display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
            <div className="spinner" style={{ borderColor: 'rgba(255,255,255,0.2)', borderTopColor: 'white' }} />
          </div>
        )}
        {error && (
          <div style={{ color: '#fca5a5', padding: 20, textAlign: 'center' }}>{error}</div>
        )}
        {!loading && !error && (
          <div ref={containerRef} style={{ position: 'relative' }} onMouseUp={handleMouseUp}>
            <canvas ref={canvasRef} style={{ display: 'block', boxShadow: '0 4px 20px rgba(0,0,0,0.4)' }} />
            <div ref={textLayerRef} className="pdfjs-text-layer" style={{
              position: 'absolute', top: 0, left: 0, pointerEvents: 'auto',
            }} />

            {/* Saved highlights overlay (visual markers on side) */}
            {pageHighlights.length > 0 && (
              <div style={{ position: 'absolute', right: -200, top: 0, width: 190, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {pageHighlights.map(h => (
                  <div key={h.id} style={{
                    background: h.color, borderRadius: 6, padding: '6px 8px', fontSize: 12,
                    boxShadow: '0 1px 4px rgba(0,0,0,0.2)', cursor: 'pointer',
                    border: activeHighlight === h.id ? '2px solid var(--accent)' : '2px solid transparent',
                  }} onClick={() => setActiveHighlight(activeHighlight === h.id ? null : h.id)}>
                    <div style={{ fontWeight: 500, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      "{h.text.slice(0, 40)}{h.text.length > 40 ? '…' : ''}"
                    </div>
                    {h.notes?.length > 0 && (
                      <div style={{ color: 'rgba(0,0,0,0.6)', fontSize: 11 }}>
                        <MessageSquare size={10} style={{ display: 'inline', marginRight: 3 }} />
                        {h.notes[0].content.slice(0, 50)}
                      </div>
                    )}
                    {activeHighlight === h.id && (
                      <button
                        className="btn btn-danger btn-sm"
                        style={{ marginTop: 4, fontSize: 11, padding: '2px 8px' }}
                        onClick={e => { e.stopPropagation(); onDeleteHighlight(h.id); setActiveHighlight(null); }}
                      >
                        <Trash2 size={11} /> Delete
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Selection popup */}
            {selectionPopup && (
              <div style={{
                position: 'absolute',
                left: selectionPopup.x,
                top: selectionPopup.y,
                transform: 'translate(-50%, -100%)',
                background: '#1f2937', borderRadius: 10, padding: '10px 12px',
                boxShadow: '0 4px 16px rgba(0,0,0,0.4)', zIndex: 100,
                display: 'flex', flexDirection: 'column', gap: 8, minWidth: 220,
              }}>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', fontStyle: 'italic' }}>
                  "{selectionPopup.text.slice(0, 60)}{selectionPopup.text.length > 60 ? '…' : ''}"
                </div>
                <div style={{ display: 'flex', gap: 5 }}>
                  {COLORS.map(c => (
                    <button key={c.key} onClick={() => setSelectedColor(c.key)}
                      style={{
                        width: 20, height: 20, borderRadius: '50%', background: c.key, border: 'none',
                        cursor: 'pointer', outline: selectedColor === c.key ? '2px solid white' : 'none',
                        outlineOffset: 1, flexShrink: 0,
                      }} />
                  ))}
                </div>
                <input
                  className="input"
                  style={{ fontSize: 12, padding: '5px 8px', background: '#374151', border: '1px solid #4b5563', color: 'white' }}
                  placeholder="Add a note (optional)"
                  value={noteInput}
                  onChange={e => setNoteInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && saveHighlight()}
                />
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-primary btn-sm" style={{ flex: 1, justifyContent: 'center' }} onClick={saveHighlight}>
                    <Highlighter size={13} /> Save Highlight
                  </button>
                  <button className="btn btn-ghost btn-sm" style={{ color: 'rgba(255,255,255,0.6)' }}
                    onClick={() => { setSelectionPopup(null); window.getSelection()?.removeAllRanges(); }}>
                    <X size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        .pdfjs-text-layer span {
          position: absolute;
          color: transparent;
          white-space: pre;
          cursor: text;
          transform-origin: 0% 0%;
        }
        .pdfjs-text-layer ::selection {
          background: rgba(26, 115, 232, 0.3);
        }
      `}</style>
    </div>
  );
}
