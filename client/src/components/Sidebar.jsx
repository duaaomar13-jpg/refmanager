import React, { useState } from 'react';
import { BookOpen, Plus, Trash2, Library, BookMarked, X } from 'lucide-react';

export default function Sidebar({ libraries, selectedLib, onSelectLib, onCreateLib, onDeleteLib, refCounts }) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  function handleCreate(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateLib(newName.trim());
    setNewName('');
    setCreating(false);
  }

  return (
    <aside style={{
      width: 'var(--sidebar-w)', background: 'var(--surface)', borderRight: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column', flexShrink: 0, overflow: 'hidden',
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 16px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10, background: 'var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <BookOpen size={18} color="#fff" />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>RefManager</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Academic References</div>
        </div>
      </div>

      <div style={{ height: 1, background: 'var(--border)', margin: '0 12px' }} />

      {/* All References */}
      <div style={{ padding: '8px 8px 4px' }}>
        <SidebarItem
          icon={<Library size={16} />}
          label="All References"
          active={selectedLib === null}
          onClick={() => onSelectLib(null)}
          count={refCounts?.total}
        />
      </div>

      <div style={{ height: 1, background: 'var(--border)', margin: '4px 12px' }} />

      {/* Libraries */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 14px 4px',
      }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          Libraries
        </span>
        <button className="btn btn-ghost btn-icon" style={{ padding: 3 }} onClick={() => setCreating(true)} title="New library">
          <Plus size={15} />
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} style={{ padding: '4px 10px 8px' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <input
              className="input"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="Library name"
              autoFocus
              style={{ fontSize: 13, padding: '6px 10px' }}
            />
            <button type="button" className="btn btn-ghost btn-icon" onClick={() => setCreating(false)}>
              <X size={14} />
            </button>
          </div>
        </form>
      )}

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px 8px' }}>
        {libraries.length === 0 && !creating && (
          <div style={{ padding: '12px 8px', fontSize: 13, color: 'var(--text-light)', textAlign: 'center' }}>
            No libraries yet
          </div>
        )}
        {libraries.map(lib => (
          <SidebarItem
            key={lib.id}
            icon={<BookMarked size={15} />}
            label={lib.name}
            active={selectedLib === lib.id}
            onClick={() => onSelectLib(lib.id)}
            count={lib.ref_count}
            onDelete={() => onDeleteLib(lib.id)}
          />
        ))}
      </div>
    </aside>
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
        display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px',
        borderRadius: 8, cursor: 'pointer', transition: 'background 0.1s',
        background: active ? 'var(--accent-light)' : hover ? 'var(--surface2)' : 'transparent',
        color: active ? 'var(--accent)' : 'var(--text)',
        fontWeight: active ? 600 : 400, fontSize: 14,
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
          style={{ padding: 3, opacity: 0.6 }}
          onClick={e => { e.stopPropagation(); onDelete(); }}
          title="Delete library"
        >
          <Trash2 size={13} />
        </button>
      )}
    </div>
  );
}
