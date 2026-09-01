import React, { useState, useEffect, useMemo } from 'react';
import { 
  StickyNote, 
  Plus, 
  Search, 
  Pin, 
  Trash2, 
  Edit3, 
  Calendar, 
  Tag, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle,
  FileText,
  Clock,
  Layers,
  Copy,
  Check,
  Eye,
  X,
  BookOpen,
  ShieldAlert,
  HelpCircle
} from 'lucide-react';
import { Note } from '../types';
import { NoteEditModal } from '../components/notes/NoteEditModal';

// Helper component to highlight search matching keywords
const HighlightText: React.FC<{ text: string; highlight: string }> = ({ text, highlight }) => {
  if (!highlight.trim() || !text) return <>{text}</>;

  const query = highlight.trim().toLowerCase();
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));

  return (
    <>
      {parts.map((part, i) => 
        part.toLowerCase() === query ? (
          <mark
            key={i}
            style={{
              background: 'rgba(245, 158, 11, 0.3)',
              color: '#f59e0b',
              fontWeight: 800,
              padding: '0 2px',
              borderRadius: '3px'
            }}
          >
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
};

export const NotesPage: React.FC = () => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [viewingNote, setViewingNote] = useState<Note | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const loadNotes = async () => {
    try {
      setIsLoading(true);
      const data = await window.tradingJournal.notes.getAll();
      setNotes(data);
    } catch (err) {
      console.error('Failed to load notes:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadNotes();
  }, []);

  // Global Ctrl+K / '/' and Escape keyboard shortcut for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in a modal or another input/textarea
      const activeTag = document.activeElement?.tagName.toLowerCase();
      const isInputActive = activeTag === 'input' || activeTag === 'textarea';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === '/' && !isInputActive) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        setSearchQuery('');
        searchInputRef.current?.blur();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const pinnedNotes = useMemo(() => notes.filter(n => n.is_pinned === 1), [notes]);
  const pinnedCount = pinnedNotes.length;

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: notes.length, pinned: pinnedCount };
    notes.forEach(n => {
      const cat = n.category || 'General';
      map[cat] = (map[cat] || 0) + 1;
    });
    return map;
  }, [notes, pinnedCount]);

  const categories = useMemo(() => {
    const cats = new Set(notes.map(n => n.category || 'General'));
    return ['all', 'pinned', ...Array.from(cats)];
  }, [notes]);

  const filteredNotes = useMemo(() => {
    return notes.filter(note => {
      // Category filter
      if (selectedCategory === 'pinned' && note.is_pinned !== 1) return false;
      if (selectedCategory !== 'all' && selectedCategory !== 'pinned' && note.category !== selectedCategory) {
        return false;
      }

      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = note.title.toLowerCase().includes(query);
        const matchesContent = note.content.toLowerCase().includes(query);
        const matchesCategory = note.category?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesContent && !matchesCategory) return false;
      }

      return true;
    });
  }, [notes, selectedCategory, searchQuery]);

  const showToast = (text: string, type: 'error' | 'success' = 'error') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3800);
  };

  const handleTogglePin = async (note: Note, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      if (note.is_pinned === 0 && pinnedCount >= 5) {
        showToast('Maximum 5 pinned notes allowed. Unpin an existing note first.', 'error');
        return;
      }

      const res = await window.tradingJournal.notes.togglePin(note.id);
      showToast(res.is_pinned ? '📌 Note pinned to top priority' : 'Note unpinned from top', 'success');
      loadNotes();

      if (viewingNote && viewingNote.id === note.id) {
        setViewingNote({ ...viewingNote, is_pinned: res.is_pinned ? 1 : 0 });
      }
    } catch (err: any) {
      console.error('Failed to toggle pin:', err);
      showToast(err.message || 'Failed to toggle pin state', 'error');
    }
  };

  const handleCopyContent = (note: Note, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      navigator.clipboard.writeText(`${note.title}\n\n${note.content}`);
      setCopiedId(note.id);
      showToast('Copied note to clipboard', 'success');
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy note:', err);
    }
  };

  const handleDelete = async (note: Note, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm(`Are you sure you want to delete "${note.title}"?`)) return;
    try {
      await window.tradingJournal.notes.delete(note.id);
      showToast('Note deleted', 'success');
      if (viewingNote?.id === note.id) setViewingNote(null);
      loadNotes();
    } catch (err) {
      console.error('Failed to delete note:', err);
      showToast('Failed to delete note', 'error');
    }
  };

  const openCreateModal = () => {
    setEditingNote(null);
    setIsEditModalOpen(true);
  };

  const openEditModal = (note: Note, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingNote(note);
    setIsEditModalOpen(true);
  };

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return isoStr;
    }
  };

  return (
    <div
      className="page-body"
      style={{
        flex: 1,
        height: '100%',
        overflowY: 'auto',
        padding: '24px 32px 80px 32px',
        scrollBehavior: 'smooth'
      }}
    >
      <div
        style={{
          maxWidth: '1440px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          width: '100%',
          animation: 'fadeIn 0.22s ease-out'
        }}
      >
        {/* Toast Notification */}
        {toastMessage && (
          <div
            style={{
              position: 'fixed',
              top: '24px',
              right: '32px',
              zIndex: 9999,
              padding: '12px 20px',
              borderRadius: 'var(--radius-lg)',
              background: toastMessage.type === 'error' ? 'rgba(225, 29, 72, 0.95)' : 'rgba(16, 185, 129, 0.95)',
              color: '#ffffff',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '13px',
              fontWeight: 700,
              animation: 'fadeIn 0.2s ease-out'
            }}
          >
            {toastMessage.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
            <span>{toastMessage.text}</span>
          </div>
        )}

        {/* Hero Header Card */}
        <div
          className="card"
          style={{
            position: 'relative',
            padding: '28px 32px',
            borderRadius: 'var(--radius-xl)',
            background: 'linear-gradient(135deg, var(--bg-card) 0%, var(--bg-card-alt) 100%)',
            border: '1px solid var(--border-card)',
            boxShadow: 'var(--shadow-lg)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px'
          }}
        >
          {/* Ambient Glow */}
          <div
            style={{
              position: 'absolute',
              top: '-40px',
              right: '-40px',
              width: '260px',
              height: '260px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)',
              pointerEvents: 'none'
            }}
          />

          {/* Top Row: Title, Pin Slots Gauge, Add Button */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, var(--accent-primary) 0%, #a855f7 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  boxShadow: '0 6px 20px var(--accent-glow)'
                }}
              >
                <StickyNote size={26} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <h1 style={{ fontSize: '24px', fontWeight: 900, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                    Important Trading Notes & Playbooks
                  </h1>
                  
                  {/* Pinned Slot Gauge Meter (Max 5) */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '7px',
                      padding: '4px 12px',
                      borderRadius: '14px',
                      background: pinnedCount >= 5 ? 'rgba(234, 179, 8, 0.18)' : 'rgba(56, 189, 248, 0.12)',
                      border: '1px solid',
                      borderColor: pinnedCount >= 5 ? '#eab308' : 'var(--border-color)',
                      color: pinnedCount >= 5 ? '#eab308' : 'var(--accent-primary)',
                      fontSize: '11.5px',
                      fontWeight: 800
                    }}
                    title="Maximum 5 notes can be pinned to top priority simultaneously"
                  >
                    <Pin size={12} style={{ transform: 'rotate(45deg)' }} />
                    <span>{pinnedCount}/5 Pinned Slots</span>
                    
                    {/* Visual 5-dot slot meter */}
                    <div style={{ display: 'flex', gap: '3px', marginLeft: '4px' }}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div
                          key={i}
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            background: i < pinnedCount ? '#eab308' : 'var(--border-subtle)',
                            boxShadow: i < pinnedCount ? '0 0 6px rgba(234, 179, 8, 0.8)' : 'none'
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <span
                    style={{
                      background: 'var(--bg-input)',
                      color: 'var(--text-secondary)',
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '3px 10px',
                      borderRadius: '12px',
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    {notes.length} Total Notes
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                  Document session prep, risk ceilings, execution checklists, and psychology reflections
                </p>
              </div>
            </div>

            {/* Action Controls */}
            <button
              className="btn btn-primary"
              onClick={openCreateModal}
              style={{
                padding: '10px 22px',
                fontSize: '13px',
                fontWeight: 700,
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 16px var(--accent-glow)'
              }}
            >
              <Plus size={16} />
              <span>New Note</span>
            </button>
          </div>

          {/* Search & Category Filter Row */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '4px', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              {/* Enhanced Search Input */}
              <div
                style={{
                  position: 'relative',
                  flex: '1 1 360px',
                  maxWidth: '520px',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <Search
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '14px',
                    color: searchQuery ? 'var(--accent-primary)' : 'var(--text-muted)',
                    transition: 'color 0.2s ease'
                  }}
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  className="form-control"
                  placeholder="Search playbooks, rules, checklists, or tags... (Ctrl + K)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    paddingLeft: '40px',
                    paddingRight: searchQuery ? '36px' : '72px',
                    fontSize: '13px',
                    borderRadius: 'var(--radius-lg)',
                    background: 'var(--bg-input)',
                    border: '1px solid',
                    borderColor: searchQuery ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    boxShadow: searchQuery ? '0 0 14px var(--accent-glow)' : 'none',
                    transition: 'all 0.2s ease',
                    height: '42px'
                  }}
                />

                {/* Keyboard Shortcut Hint / Clear Button */}
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      searchInputRef.current?.focus();
                    }}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      background: 'var(--bg-card-alt)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '50%',
                      width: '20px',
                      height: '20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    title="Clear Search (Esc)"
                  >
                    <X size={12} />
                  </button>
                ) : (
                  <div
                    style={{
                      position: 'absolute',
                      right: '10px',
                      padding: '2px 7px',
                      borderRadius: '6px',
                      background: 'var(--bg-card-alt)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '10.5px',
                      fontWeight: 800,
                      color: 'var(--text-muted)',
                      letterSpacing: '0.05em',
                      pointerEvents: 'none'
                    }}
                  >
                    CTRL + K
                  </div>
                )}
              </div>

              {/* Category Filter Tabs with Live Counts */}
              <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px', flexWrap: 'wrap' }}>
                {categories.map(cat => {
                  const isActive = selectedCategory === cat;
                  const isPinnedTab = cat === 'pinned';
                  const count = categoryCounts[cat] || 0;

                  return (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      style={{
                        padding: '6px 13px',
                        borderRadius: 'var(--radius-md)',
                        fontSize: '11.5px',
                        fontWeight: isActive ? 800 : 600,
                        cursor: 'pointer',
                        border: '1px solid',
                        borderColor: isActive 
                          ? (isPinnedTab ? '#eab308' : 'var(--accent-primary)') 
                          : 'var(--border-subtle)',
                        background: isActive 
                          ? (isPinnedTab ? 'rgba(234, 179, 8, 0.15)' : 'var(--accent-primary-subtle)') 
                          : 'var(--bg-input)',
                        color: isActive 
                          ? (isPinnedTab ? '#eab308' : 'var(--accent-primary)') 
                          : 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.15s ease',
                        boxShadow: isActive ? (isPinnedTab ? '0 0 10px rgba(234, 179, 8, 0.2)' : '0 0 10px var(--accent-glow)') : 'none'
                      }}
                    >
                      {isPinnedTab && <Pin size={11} style={{ transform: 'rotate(45deg)' }} />}
                      <span>{cat === 'all' ? 'All Notes' : cat === 'pinned' ? '📌 Pinned' : cat}</span>
                      <span
                        style={{
                          fontSize: '10px',
                          padding: '1px 6px',
                          borderRadius: '6px',
                          background: isActive ? 'rgba(0, 0, 0, 0.2)' : 'var(--bg-card-alt)',
                          opacity: 0.9,
                          fontWeight: 700
                        }}
                      >
                        {isPinnedTab ? `${count}/5` : count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Search Chips & Search Result Status Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              {/* Quick Search Chips */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                  Quick Search:
                </span>
                {[
                  { label: '🎯 Pre-Flight', term: 'checklist' },
                  { label: '⚡ London Open', term: 'london' },
                  { label: '🧠 Psychology', term: 'psychology' },
                  { label: '🛡️ Risk Rules', term: 'risk' },
                  { label: '🕊️ Detachment', term: 'blood' }
                ].map(chip => (
                  <button
                    key={chip.term}
                    type="button"
                    onClick={() => {
                      setSearchQuery(chip.term);
                      searchInputRef.current?.focus();
                    }}
                    style={{
                      padding: '3px 9px',
                      borderRadius: '12px',
                      background: searchQuery.toLowerCase() === chip.term.toLowerCase() ? 'var(--accent-primary-subtle)' : 'var(--bg-input)',
                      border: '1px solid',
                      borderColor: searchQuery.toLowerCase() === chip.term.toLowerCase() ? 'var(--accent-primary)' : 'var(--border-subtle)',
                      color: searchQuery.toLowerCase() === chip.term.toLowerCase() ? 'var(--accent-primary)' : 'var(--text-secondary)',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {/* Live Search Status Result */}
              {searchQuery.trim() && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '12px',
                    color: 'var(--accent-primary)',
                    background: 'var(--accent-primary-subtle)',
                    padding: '3px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    animation: 'fadeIn 0.15s ease-out'
                  }}
                >
                  <span>Found <strong>{filteredNotes.length}</strong> matching note{filteredNotes.length !== 1 ? 's' : ''}</span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      fontSize: '11px',
                      textDecoration: 'underline',
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 1: Pinned Notes Showcase (Anchored Top Priority) */}
        {selectedCategory === 'all' && pinnedNotes.length > 0 && !searchQuery.trim() && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '8px',
                    background: 'rgba(234, 179, 8, 0.18)',
                    color: '#eab308',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 10px rgba(234, 179, 8, 0.25)'
                  }}
                >
                  <Pin size={15} style={{ transform: 'rotate(45deg)' }} />
                </div>
                <h2 style={{ fontSize: '16px', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
                  📌 Pinned Priority Showcase
                </h2>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '8px',
                    background: 'rgba(234, 179, 8, 0.12)',
                    color: '#eab308',
                    border: '1px solid rgba(234, 179, 8, 0.3)'
                  }}
                >
                  {pinnedCount}/5 Slots
                </span>
              </div>
              <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                Highest priority rules & session playbooks (Click any card to read)
              </span>
            </div>

            {/* Pinned Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
              {pinnedNotes.map(note => {
                const color = note.color || '#38bdf8';
                const isCopied = copiedId === note.id;

                return (
                  <div
                    key={note.id}
                    onClick={() => setViewingNote(note)}
                    className="profile-interactive-card"
                    style={{
                      padding: '20px',
                      borderRadius: 'var(--radius-xl)',
                      background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.06) 0%, var(--bg-card) 100%)',
                      border: '1px solid rgba(234, 179, 8, 0.42)',
                      boxShadow: '0 4px 18px rgba(234, 179, 8, 0.09)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                      cursor: 'pointer',
                      position: 'relative'
                    }}
                  >
                    {/* Top Accent Strip */}
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: '20px',
                        right: '20px',
                        height: '3px',
                        borderRadius: '0 0 4px 4px',
                        background: color
                      }}
                    />

                    {/* Card Top: Category & Action Buttons */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: '6px',
                            background: `${color}18`,
                            color: color,
                            border: `1px solid ${color}33`,
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}
                        >
                          <HighlightText text={note.category} highlight={searchQuery} />
                        </span>

                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 800,
                            padding: '2px 7px',
                            borderRadius: '6px',
                            background: 'rgba(234, 179, 8, 0.15)',
                            color: '#eab308',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px'
                          }}
                        >
                          <Pin size={10} style={{ transform: 'rotate(45deg)' }} />
                          <span>Pinned</span>
                        </span>
                      </div>

                      {/* Action Icons */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={(e) => handleCopyContent(note, e)}
                          className="btn btn-ghost"
                          style={{ padding: '5px', color: isCopied ? 'var(--profit)' : 'var(--text-muted)' }}
                          title="Copy Note"
                        >
                          {isCopied ? <Check size={14} strokeWidth={3} /> : <Copy size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleTogglePin(note, e)}
                          className="btn btn-ghost"
                          style={{ padding: '5px', color: '#eab308' }}
                          title="Unpin Note"
                        >
                          <Pin size={15} style={{ transform: 'rotate(45deg)' }} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => openEditModal(note, e)}
                          className="btn btn-ghost"
                          style={{ padding: '5px', color: 'var(--text-secondary)' }}
                          title="Edit Note"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDelete(note, e)}
                          className="btn btn-ghost"
                          style={{ padding: '5px', color: 'var(--text-muted)' }}
                          title="Delete Note"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Note Title */}
                    <h3
                      style={{
                        fontSize: '16px',
                        fontWeight: 800,
                        color: 'var(--text-primary)',
                        margin: 0,
                        lineHeight: 1.3
                      }}
                    >
                      <HighlightText text={note.title} highlight={searchQuery} />
                    </h3>

                    {/* Note Body Preview Box */}
                    <div
                      style={{
                        fontSize: '13px',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.65,
                        whiteSpace: 'pre-line',
                        maxHeight: '130px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        background: 'var(--bg-input)',
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-subtle)'
                      }}
                    >
                      <HighlightText text={note.content} highlight={searchQuery} />
                    </div>

                    {/* Footer: Date & Character Count */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '2px', fontSize: '11px', color: 'var(--text-muted)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Clock size={12} />
                        <span>Updated {formatDate(note.updated_at)}</span>
                      </div>
                      <span>{note.content.length} chars</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 2: All Notes Grid */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              {selectedCategory === 'all' ? 'All Notes' : selectedCategory === 'pinned' ? 'Pinned Notes' : `${selectedCategory} Notes`} ({filteredNotes.length})
            </h2>
          </div>

          {filteredNotes.length === 0 ? (
            <div
              style={{
                padding: '60px 24px',
                textAlign: 'center',
                background: 'var(--bg-card)',
                borderRadius: 'var(--radius-xl)',
                border: '1px dashed var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px'
              }}
            >
              <StickyNote size={42} style={{ opacity: 0.35, color: 'var(--accent-primary)' }} />
              <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                No notes found
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0, maxWidth: '420px' }}>
                {searchQuery.trim()
                  ? `No notes matching "${searchQuery}". Try searching for another rule or strategy keyword.`
                  : 'Start writing your trading playbooks, risk rules, and psychology reminders.'}
              </p>
              <button
                className="btn btn-primary"
                onClick={openCreateModal}
                style={{ marginTop: '8px', fontSize: '13px' }}
              >
                <Plus size={15} />
                <span>Create New Note</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
              {filteredNotes.map(note => {
                const color = note.color || '#38bdf8';
                const isPinned = note.is_pinned === 1;
                const isCopied = copiedId === note.id;

                return (
                  <div
                    key={note.id}
                    onClick={() => setViewingNote(note)}
                    className="profile-interactive-card"
                    style={{
                      padding: '20px',
                      borderRadius: 'var(--radius-xl)',
                      background: isPinned ? 'linear-gradient(135deg, rgba(234, 179, 8, 0.05) 0%, var(--bg-card) 100%)' : 'var(--bg-card)',
                      border: '1px solid',
                      borderColor: isPinned ? 'rgba(234, 179, 8, 0.42)' : 'var(--border-card)',
                      boxShadow: 'var(--shadow-sm)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                      cursor: 'pointer',
                      position: 'relative'
                    }}
                  >
                    {/* Top Accent Strip */}
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: '20px',
                        right: '20px',
                        height: '3px',
                        borderRadius: '0 0 4px 4px',
                        background: color
                      }}
                    />

                    {/* Card Top: Category & Action Buttons */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: '6px',
                            background: `${color}18`,
                            color: color,
                            border: `1px solid ${color}33`,
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}
                        >
                          <HighlightText text={note.category} highlight={searchQuery} />
                        </span>

                        {isPinned && (
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 800,
                              padding: '2px 7px',
                              borderRadius: '6px',
                              background: 'rgba(234, 179, 8, 0.15)',
                              color: '#eab308',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px'
                            }}
                          >
                            <Pin size={10} style={{ transform: 'rotate(45deg)' }} />
                            <span>Pinned</span>
                          </span>
                        )}
                      </div>

                      {/* Top Action Icons */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={(e) => handleCopyContent(note, e)}
                          className="btn btn-ghost"
                          style={{ padding: '5px', color: isCopied ? 'var(--profit)' : 'var(--text-muted)' }}
                          title="Copy Note"
                        >
                          {isCopied ? <Check size={14} strokeWidth={3} /> : <Copy size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleTogglePin(note, e)}
                          className="btn btn-ghost"
                          style={{
                            padding: '5px',
                            color: isPinned ? '#eab308' : 'var(--text-muted)'
                          }}
                          title={isPinned ? 'Unpin Note' : `Pin Note (${pinnedCount}/5 used)`}
                        >
                          <Pin size={15} style={{ transform: isPinned ? 'rotate(45deg)' : 'none', transition: 'transform 0.15s ease' }} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => openEditModal(note, e)}
                          className="btn btn-ghost"
                          style={{ padding: '5px', color: 'var(--text-secondary)' }}
                          title="Edit Note"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDelete(note, e)}
                          className="btn btn-ghost"
                          style={{ padding: '5px', color: 'var(--text-muted)' }}
                          title="Delete Note"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Note Title */}
                    <h3
                      style={{
                        fontSize: '16px',
                        fontWeight: 800,
                        color: 'var(--text-primary)',
                        margin: 0,
                        lineHeight: 1.3
                      }}
                    >
                      <HighlightText text={note.title} highlight={searchQuery} />
                    </h3>

                    {/* Note Body Preview Box */}
                    <div
                      style={{
                        fontSize: '13px',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.65,
                        whiteSpace: 'pre-line',
                        maxHeight: '130px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        background: 'var(--bg-input)',
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-subtle)'
                      }}
                    >
                      <HighlightText text={note.content} highlight={searchQuery} />
                    </div>

                    {/* Footer: Date & Character Count */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '2px', fontSize: '11px', color: 'var(--text-muted)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Clock size={12} />
                        <span>Updated {formatDate(note.updated_at)}</span>
                      </div>
                      <span>{note.content.length} chars</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Note Reader Modal (Full View Mode) */}
      {viewingNote && (
        <div className="modal-overlay" onClick={() => setViewingNote(null)}>
          <div
            className="modal-content"
            style={{
              maxWidth: '720px',
              width: '94%',
              maxHeight: '88vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              padding: '28px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Reader Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      background: `${viewingNote.color || '#38bdf8'}18`,
                      color: viewingNote.color || '#38bdf8',
                      border: `1px solid ${viewingNote.color || '#38bdf8'}33`,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em'
                    }}
                  >
                    {viewingNote.category}
                  </span>

                  {viewingNote.is_pinned === 1 && (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '6px',
                        background: 'rgba(234, 179, 8, 0.15)',
                        color: '#eab308',
                        border: '1px solid rgba(234, 179, 8, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                    >
                      <Pin size={10} style={{ transform: 'rotate(45deg)' }} />
                      <span>PINNED PRIORITY</span>
                    </span>
                  )}
                </div>

                <h2 style={{ fontSize: '22px', fontWeight: 900, color: 'var(--text-primary)', margin: 0, lineHeight: 1.25 }}>
                  {viewingNote.title}
                </h2>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '11.5px', color: 'var(--text-muted)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={12} />
                    <span>Created: {formatDate(viewingNote.created_at)}</span>
                  </div>
                  <span>•</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={12} />
                    <span>Last Updated: {formatDate(viewingNote.updated_at)}</span>
                  </div>
                </div>
              </div>

              <button className="btn btn-ghost" onClick={() => setViewingNote(null)} style={{ padding: '6px' }}>
                <X size={18} />
              </button>
            </div>

            {/* Reader Content Body */}
            <div
              style={{
                fontSize: '14.5px',
                lineHeight: 1.75,
                color: 'var(--text-primary)',
                whiteSpace: 'pre-line',
                padding: '20px',
                background: 'var(--bg-input)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-subtle)',
                minHeight: '180px'
              }}
            >
              {viewingNote.content}
            </div>

            {/* Reader Footer Controls */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => handleTogglePin(viewingNote)}
                className="btn btn-secondary"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: viewingNote.is_pinned === 1 ? '#eab308' : 'var(--text-secondary)'
                }}
              >
                <Pin size={14} style={{ transform: viewingNote.is_pinned === 1 ? 'rotate(45deg)' : 'none' }} />
                <span>{viewingNote.is_pinned === 1 ? 'Unpin Note' : 'Pin Note (Max 5)'}</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => handleCopyContent(viewingNote)}
                  className="btn btn-secondary"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  {copiedId === viewingNote.id ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedId === viewingNote.id ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const noteToEdit = viewingNote;
                    setViewingNote(null);
                    openEditModal(noteToEdit);
                  }}
                  className="btn btn-primary"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Edit3 size={14} />
                  <span>Edit Note</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Note Create/Edit Modal */}
      {isEditModalOpen && (
        <NoteEditModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          note={editingNote}
          pinnedCount={pinnedCount}
          onSaved={loadNotes}
        />
      )}
    </div>
  );
};
