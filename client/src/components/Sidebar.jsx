import React, { useState } from 'react';
import {
  BookOpen, Plus, Trash2, Library, BookMarked, X,
  FileText, ChevronDown, ChevronRight, Tag, FolderOpen,
} from 'lucide-react';

export default function Sidebar({
  libraries, selectedLib, onSelectLib, onCreateLib, onDeleteLib,
  refs, selectedRefId, onSelectRef, refCounts,
}) {
  const [creatingLib, setCreatingLib] = useState(false);
  const [newLibName, setNewLibName] = useState('');
  const [sourcesOpen, setSourcesOpen] = useState(true);
  const [libsOpen, setLibsOpen] = useState(true);

  function handleCreateLib(e) {
    e.preventDefault();
    if (!newLibName.trim()) return;
    onCreateLib(newLibName.trim());
    setNewLibName('');
    setCreatingLib(false);
  }

  // Group refs by chapter tags
  const chapters = {};
  const noChapter = [];
  const CHAPTER_PRESETS = [
    'chapter 1','chapter 2','chapter 3','chapter 4','chapter 5',
    'introduction','literature review','theoretical framework',
    'methodology','results','discussion','conclusion','background','analysis',
  ];

  (refs || []).forEach(r => {
    const chapterTags = (r.tags || []).filter(t =>
      CHAPTER_PRESETS.includes(t.toLowerCase()) || /^chapter\s+\d+$/i.test(t)
    );
    if (chapterTags.length === 0) {
      noChapter.push(r);
    } else {
      chapterTags.forEach(ch => {
        if (!chapters[ch]) chapters[ch] = [];
        chapters[ch].push(r);
      });
    }
  });

  const hasChapters = Object.keys(chapters).length > 0;

  return (
    <aside style={{
      width: 'var(--sidebar-w)', background: 'var(--surface)', borderRight: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column', flexShrink: 0, overflow: 'hidden',
    }}>
      {/* Logo */}
      <div style={{ padding: '16px 14px 10px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 10, background: 'var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <BookOpen size={17} color="#fff" />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>RefManager</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Academic References</div>
        </div>
      </div>

      <div style={{ height: 1, background: 'var(--border)', margin: '0 10px 4px' }} />

      {/* All References */}
      <div style={{ padding: '4px 8px' }}>
        <SidebarItem
          icon={<Library size={15} />}
          label="All References"
          active={selectedLib === null && !selectedRefId}
          onClick={() => { onSelectLib(null); onSelectRef && onSelectRef(null); }}
          count={refCounts?.total}
        />
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px 12px' }}>

        {/* ── SOURCES SECTION ── */}
        <SectionHeader
          label="Sources"
          open={sourcesOpen}
          onToggle={() => setSourcesOpen(p => !p)}
          count={(refs || []).length}
        />

        {sourcesOpen && (refs || []).length === 0 && (
          <div style={{ fontSize: 12, color: 'var(--text-light)', padding: '4px 10px 8px' }}>No sources yet</div>
        )}

        {sourcesOpen && (
          <>
            {/* Categorised by chapter */}
            {Object.entries(chapters).sort(([a], [b]) => a.localeCompare(b)).map(([ch, chRefs]) => (
              <ChapterGroup
                key={ch}
                name={ch}
                refs={chRefs}
                selectedRefId={selectedRefId}
                onSelectRef={id => { onSelectLib(null); onSelectRef && onSelectRef(id); }}
              />
            ))}

            {/* Uncategorised */}
            {noChapter.length > 0 && (
              <>
                {hasChapters && (
                  <div style={{ fontSize: 10, color: 'var(--text-light)', padding: '6px 10px 2px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
                    Uncategorised
                  </div>
                )}
                {noChapter.map(r => (
                  <RefItem
                    key={r.id}
                    r={r}
                    active={selectedRefId === r.id}
                    onClick={() => { onSelectLib(null); onSelectRef && onSelectRef(r.id); }}
                  />
                ))}
              </>
            )}
          </>
        )}

        <div style={{ height: 1, background: 'var(--border)', margin: '6px 4px' }} />

        {/* ── LIBRARIES SECTION ── */}
        <SectionHeader
          label="Libraries"
          open={libsOpen}
          onToggle={() => setLibsOpen(p => !p)}
          onAdd={() => setCreatingLib(true)}
          addTitle="New library"
        />

        {creatingLib && (
          <form onSubmit={handleCreateLib} style={{ padding: '4px 6px 8px' }}>
            <div style={{ display: 'flex', gap: 4 }}>
              <input
                className="input"
                value={newLibName}
                onChange={e => setNewLibName(e.target.value)}
                placeholder="Library name"
                autoFocus
                style={{ fontSize: 13, padding: '5px 9px' }}
              />
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setCreatingLib(false)}>
                <X size={13} />
              </button>
            </div>
          </form>
        )}

        {libsOpen && (
          <>
            {libraries.length === 0 && !creatingLib && (
              <div style={{ fontSize: 12, color: 'var(--text-light)', padding: '4px 10px 8px' }}>No libraries yet</div>
            )}
            {libraries.map(lib => (
              <SidebarItem
                key={lib.id}
                icon={<BookMarked size={14} />}
                label={lib.name}
                active={selectedLib === lib.id}
                onClick={() => { onSelectLib(lib.id); onSelectRef && onSelectRef(null); }}
                count={lib.ref_count}
                onDelete={() => onDeleteLib(lib.id)}
              />
            ))}
          </>
        )}
      </div>
    </aside>
  );
}

function SectionHeader({ label, open, onToggle, count, onAdd, addTitle }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '6px 8px 2px', gap: 2 }}>
      <button onClick={onToggle} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
        {open ? <ChevronDown size={12} color="var(--text-muted)" /> : <ChevronRight size={12} color="var(--text-muted)" />}
        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{label}</span>
        {count !== undefined && (
          <span style={{ fontSize: 10, color: 'var(--text-light)', background: 'var(--surface2)', borderRadius: 99, padding: '0 5px', fontWeight: 600 }}>{count}</span>
        )}
      </button>
      {onAdd && (
        <button className="btn btn-ghost btn-icon" style={{ padding: 3 }} onClick={onAdd} title={addTitle}>
          <Plus size={13} />
        </button>
      )}
    </div>
  );
}

function ChapterGroup({ name, refs, selectedRefId, onSelectRef }) {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <div
        onClick={() => setOpen(p => !p)}
        style={{
          display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px',
          cursor: 'pointer', fontSize: 11, fontWeight: 600,
          color: '#4338ca', borderRadius: 6,
        }}
      >
        {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        <FolderOpen size={11} />
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
        <span style={{ fontSize: 10, color: '#6366f1', background: '#e0e7ff', borderRadius: 99, padding: '0 5px' }}>{refs.length}</span>
      </div>
      {open && refs.map(r => (
        <RefItem
          key={r.id}
          r={r}
          active={selectedRefId === r.id}
          onClick={() => onSelectRef(r.id)}
          indent
        />
      ))}
    </div>
  );
}

function RefItem({ r, active, onClick, indent }) {
  const [hover, setHover] = useState(false);
  const shortTitle = (r.title || 'Untitled').slice(0, 36) + ((r.title || '').length > 36 ? '…' : '');
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title={r.title}
      style={{
        display: 'flex', alignItems: 'flex-start', gap: 6,
        padding: `4px 8px 4px ${indent ? 22 : 10}px`,
        borderRadius: 7, cursor: 'pointer', transition: 'background 0.1s',
        background: active ? 'var(--accent-light)' : hover ? 'var(--surface2)' : 'transparent',
        borderLeft: active ? '2px solid var(--accent)' : '2px solid transparent',
      }}
    >
      <FileText size={12} color={active ? 'var(--accent)' : 'var(--text-light)'} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, color: active ? 'var(--accent)' : 'var(--text)', fontWeight: active ? 600 : 400, lineHeight: 1.35 }}>
          {shortTitle}
        </div>
        {(r.authors || r.year) && (
          <div style={{ fontSize: 10, color: 'var(--text-light)', marginTop: 1 }}>
            {r.authors ? r.authors.split(';')[0].trim() : ''}
            {r.year ? (r.authors ? `, ${r.year}` : r.year) : ''}
          </div>
        )}
      </div>
    </div>
  );
}

function SidebarItem({ icon, label, active, onClick, count, onDelete }) {
  const [hover, setHover] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 7, padding: '6px 10px',
        borderRadius: 8, cursor: 'pointer', transition: 'background 0.1s',
        background: active ? 'var(--accent-light)' : hover ? 'var(--surface2)' : 'transparent',
        color: active ? 'var(--accent)' : 'var(--text)',
        fontWeight: active ? 600 : 400, fontSize: 13,
      }}
    >
      <span style={{ flexShrink: 0, opacity: active ? 1 : 0.6 }}>{icon}</span>
      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
      {count !== undefined && count > 0 && (
        <span style={{
          fontSize: 11, fontWeight: 600, color: active ? 'var(--accent)' : 'var(--text-muted)',
          background: active ? '#d2e3fc' : 'var(--surface2)', borderRadius: 99, padding: '1px 6px',
        }}>{count}</span>
      )}
      {onDelete && hover && (
        <button
          className="btn btn-ghost btn-icon"
          style={{ padding: 3, opacity: 0.6, flexShrink: 0 }}
          onClick={e => { e.stopPropagation(); onDelete(); }}
          title="Delete library"
        >
          <Trash2 size={12} />
        </button>
      )}
    </div>
  );
}
