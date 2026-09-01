import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Save, 
  Pin, 
  Tag, 
  Palette, 
  FileText, 
  AlertCircle,
  Sparkles,
  Check,
  Eye,
  Edit2,
  Bold,
  List,
  CheckSquare,
  ListOrdered,
  Quote,
  AlertTriangle,
  Lightbulb
} from 'lucide-react';
import { Note } from '../../types';

interface NoteEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  note: Note | null;
  pinnedCount: number;
  onSaved: () => void;
}

const CATEGORY_OPTIONS = [
  'General',
  'Market Strategy',
  'Psychology',
  'Risk Management',
  'Daily Plan',
  'Trade Review',
  'Rules & Checklist'
];

const COLOR_OPTIONS = [
  { name: 'Sky Cyan', hex: '#38bdf8' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Amber Gold', hex: '#f59e0b' },
  { name: 'Purple Neon', hex: '#a855f7' },
  { name: 'Rose Red', hex: '#f43f5e' },
  { name: 'Indigo Blue', hex: '#6366f1' }
];

export const NoteEditModal: React.FC<NoteEditModalProps> = ({
  isOpen,
  onClose,
  note,
  pinnedCount,
  onSaved
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [color, setColor] = useState('#38bdf8');
  const [isPinned, setIsPinned] = useState(false);
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isEditing = Boolean(note);
  const isCurrentlyPinned = Boolean(note?.is_pinned);
  const isPinLimitReached = pinnedCount >= 5 && !isCurrentlyPinned;

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setCategory(note.category || 'General');
      setColor(note.color || '#38bdf8');
      setIsPinned(note.is_pinned === 1);
    } else {
      setTitle('');
      setContent('');
      setCategory('General');
      setColor('#38bdf8');
      setIsPinned(false);
    }
    setActiveTab('edit');
    setErrorMsg(null);
  }, [note, isOpen]);

  if (!isOpen) return null;

  const handleTogglePin = () => {
    if (!isPinned && isPinLimitReached) {
      setErrorMsg('Maximum 5 pinned notes allowed. Unpin an existing note before pinning this one.');
      return;
    }
    setErrorMsg(null);
    setIsPinned(!isPinned);
  };

  const insertSnippet = (before: string, after: string = '', defaultText: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.substring(start, end) || defaultText;
    const replacement = `${before}${selected}${after}`;

    const newContent = content.substring(0, start) + replacement + content.substring(end);
    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    }, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setErrorMsg('Please enter both title and content for this note.');
      return;
    }

    try {
      setIsSaving(true);
      setErrorMsg(null);

      if (isEditing && note) {
        await window.tradingJournal.notes.update(note.id, {
          title: title.trim(),
          content: content.trim(),
          category,
          color,
          is_pinned: isPinned
        });
      } else {
        await window.tradingJournal.notes.create({
          title: title.trim(),
          content: content.trim(),
          category,
          color,
          is_pinned: isPinned
        });
      }

      onSaved();
      onClose();
    } catch (err: any) {
      console.error('Failed to save note:', err);
      setErrorMsg(err.message || 'Failed to save note.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{
          maxWidth: '740px',
          width: '95%',
          maxHeight: '92vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          padding: '28px'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header" style={{ paddingBottom: '16px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: 'var(--radius-md)',
                background: `${color}18`,
                border: `1px solid ${color}44`,
                color: color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: `0 4px 14px ${color}25`
              }}
            >
              <FileText size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ fontSize: '19px', fontWeight: 900, margin: 0, color: 'var(--text-primary)' }}>
                  {isEditing ? 'Edit Important Note' : 'Create Important Note'}
                </h2>
                {isPinned && (
                  <span
                    style={{
                      background: 'rgba(234, 179, 8, 0.15)',
                      color: '#eab308',
                      fontSize: '11px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '8px',
                      border: '1px solid rgba(234, 179, 8, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Pin size={10} style={{ transform: 'rotate(45deg)' }} />
                    <span>PINNED</span>
                  </span>
                )}
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '3px 0 0 0' }}>
                Document critical execution rules, psychology mantras, and session playbooks
              </p>
            </div>
          </div>
          <button className="btn btn-ghost" onClick={onClose} style={{ padding: '6px' }}>
            <X size={18} />
          </button>
        </div>

        {errorMsg && (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(244, 63, 94, 0.12)',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              color: '#f43f5e',
              fontSize: '12.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Note Title */}
          <div className="form-group">
            <label className="form-label" style={{ fontWeight: 800, fontSize: '13px' }}>
              Note Title <span style={{ color: 'var(--loss)' }}>*</span>
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. London Open Liquidity Sweep Rules"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              autoFocus
              style={{ fontSize: '14px', fontWeight: 600, padding: '10px 14px' }}
            />
          </div>

          {/* Category & Color Selector Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
            {/* Category */}
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                <Tag size={14} color="var(--accent-primary)" />
                <span>Category</span>
              </label>
              <select
                className="form-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ padding: '9px 12px' }}
              >
                {CATEGORY_OPTIONS.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Accent Color Palette */}
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                <Palette size={14} color={color} />
                <span>Card Accent Glow</span>
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingTop: '4px' }}>
                {COLOR_OPTIONS.map(c => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setColor(c.hex)}
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '50%',
                      background: c.hex,
                      border: color === c.hex ? '2px solid #ffffff' : '1px solid var(--border-subtle)',
                      boxShadow: color === c.hex ? `0 0 12px ${c.hex}` : 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff',
                      transition: 'transform 0.15s ease',
                      transform: color === c.hex ? 'scale(1.15)' : 'scale(1)'
                    }}
                    title={c.name}
                  >
                    {color === c.hex && <Check size={15} strokeWidth={3} />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Pin Option (Max 5 notes with visual slot meter) */}
          <div
            style={{
              padding: '14px 18px',
              borderRadius: 'var(--radius-lg)',
              background: isPinned ? 'linear-gradient(90deg, rgba(234, 179, 8, 0.12) 0%, var(--bg-card-alt) 100%)' : 'var(--bg-card-alt)',
              border: '1px solid',
              borderColor: isPinned ? 'rgba(234, 179, 8, 0.45)' : 'var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
              transition: 'all 0.18s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: isPinned ? 'rgba(234, 179, 8, 0.2)' : 'var(--bg-input)',
                  color: isPinned ? '#eab308' : 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: isPinned ? '0 0 12px rgba(234, 179, 8, 0.3)' : 'none'
                }}
              >
                <Pin size={18} style={{ transform: isPinned ? 'rotate(45deg)' : 'none', transition: 'transform 0.2s ease' }} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '13.5px', fontWeight: 800, color: isPinned ? '#eab308' : 'var(--text-primary)' }}>
                    Pin Note to Top Priority
                  </span>
                  {/* Slot Dots Indicator */}
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    {Array.from({ length: 5 }).map((_, i) => {
                      const isOccupied = i < (isPinned && !isCurrentlyPinned ? pinnedCount + 1 : pinnedCount);
                      return (
                        <div
                          key={i}
                          style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '50%',
                            background: isOccupied ? '#eab308' : 'var(--border-subtle)',
                            boxShadow: isOccupied ? '0 0 5px rgba(234, 179, 8, 0.6)' : 'none'
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  Maximum 5 pinned notes stay anchored at the top of your workspace ({pinnedCount}/5 slots filled)
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTogglePin}
              style={{
                padding: '7px 16px',
                borderRadius: 'var(--radius-md)',
                fontSize: '12px',
                fontWeight: 800,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: isPinned ? '#eab308' : 'var(--border-color)',
                background: isPinned ? 'rgba(234, 179, 8, 0.22)' : 'var(--bg-input)',
                color: isPinned ? '#eab308' : 'var(--text-secondary)',
                boxShadow: isPinned ? '0 0 12px rgba(234, 179, 8, 0.25)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              {isPinned ? '📌 Pinned' : 'Pin Note'}
            </button>
          </div>

          {/* Content Editor Toolbar & View Switcher */}
          <div className="form-group">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('edit')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: '1px solid',
                    borderColor: activeTab === 'edit' ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    background: activeTab === 'edit' ? 'var(--accent-primary-subtle)' : 'var(--bg-card-alt)',
                    color: activeTab === 'edit' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Edit2 size={12} />
                  <span>Write</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: '1px solid',
                    borderColor: activeTab === 'preview' ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    background: activeTab === 'preview' ? 'var(--accent-primary-subtle)' : 'var(--bg-card-alt)',
                    color: activeTab === 'preview' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Eye size={12} />
                  <span>Preview</span>
                </button>
              </div>

              {activeTab === 'edit' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => insertSnippet('**', '**', 'bold text')}
                    className="btn btn-ghost"
                    style={{ padding: '4px 7px', fontSize: '11px' }}
                    title="Bold (**text**)"
                  >
                    <Bold size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('• ', '', 'Bullet item')}
                    className="btn btn-ghost"
                    style={{ padding: '4px 7px', fontSize: '11px' }}
                    title="Bullet point (• item)"
                  >
                    <List size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('- [ ] ', '', 'Checklist task')}
                    className="btn btn-ghost"
                    style={{ padding: '4px 7px', fontSize: '11px' }}
                    title="Checklist item (- [ ] task)"
                  >
                    <CheckSquare size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('1. ', '', 'Numbered step')}
                    className="btn btn-ghost"
                    style={{ padding: '4px 7px', fontSize: '11px' }}
                    title="Numbered list (1. item)"
                  >
                    <ListOrdered size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('> ', '', 'Quoted rule or mantra')}
                    className="btn btn-ghost"
                    style={{ padding: '4px 7px', fontSize: '11px' }}
                    title="Quote (> quote)"
                  >
                    <Quote size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('⚠️ RISK ALERT: ', '', 'Maximum drawdown ceiling!')}
                    className="btn btn-ghost"
                    style={{ padding: '4px 7px', fontSize: '11px', color: '#f59e0b' }}
                    title="Risk Alert Banner"
                  >
                    <AlertTriangle size={13} />
                  </button>
                </div>
              )}
            </div>

            {activeTab === 'edit' ? (
              <textarea
                ref={textareaRef}
                className="form-control"
                rows={10}
                placeholder="Write your execution checklist, trading psychology rules, or session notes...&#10;&#10;Examples:&#10;• 1. Check DXY & Economic calendar before session open&#10;• 2. Wait for liquidity sweep & MSS displacement&#10;• 3. Max risk is strictly 1% per position"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                style={{
                  fontFamily: 'inherit',
                  fontSize: '13.5px',
                  lineHeight: 1.6,
                  resize: 'vertical',
                  padding: '14px'
                }}
                required
              />
            ) : (
              <div
                style={{
                  minHeight: '230px',
                  maxHeight: '340px',
                  overflowY: 'auto',
                  padding: '16px',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '13.5px',
                  lineHeight: 1.7,
                  color: 'var(--text-primary)',
                  whiteSpace: 'pre-line'
                }}
              >
                {content.trim() ? content : <span style={{ color: 'var(--text-muted)' }}>Nothing to preview yet. Switch back to Write mode to enter text.</span>}
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={isSaving}
              style={{ padding: '8px 18px' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSaving}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 22px', fontSize: '13px' }}
            >
              <Save size={15} />
              <span>{isSaving ? 'Saving...' : isEditing ? 'Update Note' : 'Create Note'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
