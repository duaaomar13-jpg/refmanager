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
  const renderTaskRef = useRef(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.4);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectionPopup, setSelectionPopup] = useState(null);
  const [selectedColor, setSelectedColor] = useState('#fef08a');
  const [noteInput, setNoteInput] = useState('');
  const [activeHighlight, setActiveHighlight] = useState(null);

  // Load PDF.js
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const pdfjsLib = await import('pdfjs-dist');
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

  // Render page + text layer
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
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const task = pdfPage.render({ canvasContext: canvas.getContext('2d'), viewport });
      renderTaskRef.current = task;
      await task.promise;

      if (textLayerRef.current) {
        textLayerRef.current.innerHTML = '';
        textLayerRef.current.style.width = viewport.width + 'px';
        textLayerRef.current.style.height = viewport.height + 'px';
        const textContent = await pdfPage.getTextContent();
        const { renderTextLayer } = await import('pdfjs-dist');
        renderTextLayer({ textContentSource: textContent, container: textLayerRef.current, viewport, textDivs: [] });
      }
    } catch (err) {
      if (err.name !== 'RenderingCancelledException') console.error(err);
    }
  }, [page, scale]);

  useEffect(() => { if (!loading) renderPage(); }, [loading, renderPage]);

  // Capture text selection with position rects
  function handleMouseUp(e) {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) { setSelectionPopup(null); return; }
    const text = sel.toString().trim();
    if (!text || text.length < 2) return;

    const range = sel.getRangeAt(0);
    const container = containerRef.current;
    const containerRect = container.getBoundingClientRect();

    // Capture all rects of the selection (handles multi-line)
    const clientRects = Array.from(range.getClientRects()).filter(r => r.width > 2 && r.height > 2);
    const rects = clientRects.map(r => ({
      x: r.left - containerRect.left,
      y: r.top - containerRect.top,
      w: r.width,
      h: r.height,
    }));

    // Position popup above the selection
    const popupRect = range.getBoundingClientRect();
    setSelectionPopup({
      text,
      rects,
      popupX: popupRect.left - containerRect.left + popupRect.width / 2,
      popupY: popupRect.top - containerRect.top - 8,
    });
  }

  async function saveHighlight() {
    if (!selectionPopup) return;
    const position_data = { rects: selectionPopup.rects, scale };
    await onAddHighlight({
      reference_id: referenceId,
      text: selectionPopup.text,
      page_number: page,
      color: selectedColor,
      note: noteInput.trim(),
      position_data,
    });
    window.getSelection()?.removeAllRanges();
    setSelectionPopup(null);
    setNoteInput('');
  }

  const pageHighlights = highlights.filter(h => h.page_number === page);

  // Compute rendered highlight rects (accounting for zoom changes)
  function getRenderedRects(h) {
    if (!h.position_data?.rects) return [];
    const savedScale = h.position_data.scale || scale;
    const scaleRatio = scale / savedScale;
    return h.position_data.rects.map(r => ({
      x: r.x * scaleRatio,
      y: r.y * scaleRatio,
      w: r.w * scaleRatio,
      h: r.h * scaleRatio,
    }));
  }

  return (
    <div style={{ display: 'flex', height: '100%', background: '#525659', position: 'relative', flexDirection: 'column' }}>
      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px',
        background: '#3c3f41', color: '#e8eaed', flexShrink: 0, flexWrap: 'wrap',
      }}>
        <button className="btn btn-ghost btn-sm" style={{ color: '#e8eaed' }} onClick={onClose}>
          <X size={15} /> Close
        </button>
        <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.2)' }} />

        <button className="btn btn-ghost btn-icon" style={{ color: '#e8eaed' }}
          onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}>
          <ChevronLeft size={16} />
        </button>
        <span style={{ fontSize: 13, minWidth: 90, textAlign: 'center' }}>Page {page} / {totalPages}</span>
        <button className="btn btn-ghost btn-icon" style={{ color: '#e8eaed' }}
          onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
          <ChevronRight size={16} />
        </button>

        <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.2)' }} />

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
        <Highlighter size={14} color="#e8eaed" />
        {COLORS.map(c => (
          <button key={c.key} title={c.label} onClick={() => setSelectedColor(c.key)}
            style={{
              width: 18, height: 18, borderRadius: '50%', background: c.key, border: 'none',
              cursor: 'pointer', outline: selectedColor === c.key ? '2px solid white' : 'none',
              outlineOffset: 1,
            }} />
        ))}

        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
          Select text to highlight
        </span>
      </div>

      {/* PDF + side panel */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>
        {/* PDF scroll area */}
        <div style={{ flex: 1, overflow: 'auto', display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
          {loading && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
              <div className="spinner" style={{ borderColor: 'rgba(255,255,255,0.2)', borderTopColor: 'white' }} />
            </div>
          )}
          {error && <div style={{ color: '#fca5a5', padding: 20 }}>{error}</div>}
          {!loading && !error && (
            <div ref={containerRef} style={{ position: 'relative', flexShrink: 0 }} onMouseUp={handleMouseUp}>
              <canvas ref={canvasRef} style={{ display: 'block', boxShadow: '0 4px 20px rgba(0,0,0,0.4)' }} />

              {/* Text layer for text selection */}
              <div ref={textLayerRef} className="pdfjs-text-layer" style={{
                position: 'absolute', top: 0, left: 0, pointerEvents: 'auto', overflow: 'hidden',
              }} />

              {/* Highlight overlays — drawn on top of text layer */}
              {pageHighlights.map(h => {
                const rects = getRenderedRects(h);
                return rects.map((r, i) => (
                  <div key={`${h.id}-${i}`}
                    onClick={() => setActiveHighlight(activeHighlight === h.id ? null : h.id)}
                    style={{
                      position: 'absolute',
                      left: r.x, top: r.y, width: r.w, height: r.h,
                      background: h.color,
                      opacity: 0.45,
                      pointerEvents: 'auto',
                      cursor: 'pointer',
                      borderRadius: 2,
                      mixBlendMode: 'multiply',
                    }} />
                ));
              })}

              {/* Active highlight tooltip */}
              {activeHighlight != null && (() => {
                const h = pageHighlights.find(x => x.id === activeHighlight);
                if (!h) return null;
                const rects = getRenderedRects(h);
                const first = rects[0];
                if (!first) return null;
                return (
                  <div style={{
                    position: 'absolute',
                    left: first.x, top: first.y - 10,
                    transform: 'translateY(-100%)',
                    background: '#1f2937', borderRadius: 8, padding: '8px 10px',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.4)', zIndex: 200,
                    minWidth: 180, maxWidth: 280,
                  }}>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginBottom: 6, fontStyle: 'italic' }}>
                      "{h.text.slice(0, 80)}{h.text.length > 80 ? '…' : ''}"
                    </div>
                    {h.notes?.length > 0 && (
                      <div style={{ fontSize: 12, color: '#93c5fd', marginBottom: 6 }}>
                        <MessageSquare size={10} style={{ display: 'inline', marginRight: 4 }} />
                        {h.notes[0].content}
                      </div>
                    )}
                    <button className="btn btn-danger btn-sm" style={{ fontSize: 11, padding: '2px 8px' }}
                      onClick={e => { e.stopPropagation(); onDeleteHighlight(h.id); setActiveHighlight(null); }}>
                      <Trash2 size={11} /> Delete
                    </button>
                    <button className="btn btn-ghost btn-sm" style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginLeft: 4 }}
                      onClick={() => setActiveHighlight(null)}>
                      <X size={11} />
                    </button>
                  </div>
                );
              })()}

              {/* Selection popup */}
              {selectionPopup && (
                <div style={{
                  position: 'absolute',
                  left: selectionPopup.popupX,
                  top: selectionPopup.popupY,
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
                    autoFocus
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

        {/* Highlights side panel */}
        {pageHighlights.length > 0 && (
          <div style={{
            width: 200, flexShrink: 0, overflowY: 'auto', padding: '16px 10px',
            background: '#3c3f41', borderLeft: '1px solid rgba(255,255,255,0.1)',
          }}>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: 600, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 }}>
              Highlights — p.{page}
            </div>
            {pageHighlights.map(h => (
              <div key={h.id} onClick={() => setActiveHighlight(activeHighlight === h.id ? null : h.id)}
                style={{
                  background: h.color, borderRadius: 6, padding: '7px 8px', fontSize: 12,
                  marginBottom: 7, cursor: 'pointer', opacity: 0.92,
                  border: activeHighlight === h.id ? '2px solid white' : '2px solid transparent',
                }}>
                <div style={{ fontWeight: 500, color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
                  "{h.text}"
                </div>
                {h.notes?.length > 0 && (
                  <div style={{ fontSize: 11, color: 'rgba(0,0,0,0.6)', marginTop: 4 }}>
                    <MessageSquare size={9} style={{ display: 'inline', marginRight: 3 }} />
                    {h.notes[0].content}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .pdfjs-text-layer span {
          position: absolute; color: transparent; white-space: pre;
          cursor: text; transform-origin: 0% 0%;
        }
        .pdfjs-text-layer ::selection { background: rgba(26, 115, 232, 0.35); }
      `}</style>
    </div>
  );
}
