import React, { useState } from 'react';
import { X, Save, User, Calendar, GraduationCap, Quote, FileText, Sparkles } from 'lucide-react';
import { UserProfile } from '../../types';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  onProfileUpdated: (updated: UserProfile) => void;
}

const MOTTO_PRESETS = [
  "Giving up is not in the blood sir, it's not in the blood 🕊️",
  "Discipline equals freedom • Process over outcome, always.",
  "Strict risk management beats market prediction every single day.",
  "Cut losers ruthlessly, let winners run with systematic trailing stops."
];

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  onProfileUpdated
}) => {
  const [name, setName] = useState(profile.name || 'Sid');
  const [age, setAge] = useState<number | string>(profile.age !== null && profile.age !== undefined ? profile.age : 23);
  const [birthDate, setBirthDate] = useState(profile.birth_date || '2003-05-14');
  const [education, setEducation] = useState(profile.education || 'B.Tech / Quantitative Trading & Computer Science');
  const [bio, setBio] = useState(profile.bio || 'Disciplined prop & personal trader dedicated to systematic execution, risk mastery, and relentless self-improvement.');
  const [philosophy, setPhilosophy] = useState(profile.philosophy || "Giving up is not in the blood sir, it's not in the blood 🕊️");
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Name is required');
      return;
    }

    try {
      setIsSaving(true);
      const parsedAge = age !== '' ? Number(age) : null;
      const res = await window.tradingJournal.profile.update({
        name: name.trim(),
        age: parsedAge,
        birth_date: birthDate.trim() || null,
        education: education.trim() || null,
        bio: bio.trim() || null,
        philosophy: philosophy.trim() || null
      });

      onProfileUpdated(res);
      onClose();
    } catch (err: any) {
      console.error('Failed to update profile:', err);
      alert('Failed to update profile: ' + (err.message || err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: '580px', width: '92%', maxHeight: '92vh', overflowY: 'auto', padding: '26px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header" style={{ paddingBottom: '14px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, var(--accent-primary) 0%, #a855f7 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 14px var(--accent-glow)'
              }}
            >
              <User size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '19px', fontWeight: 900, margin: 0, color: 'var(--text-primary)' }}>
                Edit Sid's Performance Profile
              </h2>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Update your identity details, degree credentials, and core philosophy
              </span>
            </div>
          </div>
          <button className="btn btn-ghost" onClick={onClose} style={{ padding: '6px' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '10px' }}>
          {/* Name & Age Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                <User size={14} color="var(--accent-primary)" />
                <span>Full Name</span>
              </label>
              <input
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sid"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                <Calendar size={14} color="var(--accent-primary)" />
                <span>Age</span>
              </label>
              <input
                type="number"
                className="form-control"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 23"
                min={10}
                max={120}
              />
            </div>
          </div>

          {/* Education & Degree */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
              <GraduationCap size={14} color="#a855f7" />
              <span>Education & Degree Credentials</span>
            </label>
            <input
              type="text"
              className="form-control"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              placeholder="e.g. B.Tech / Quantitative Trading & Computer Science"
            />
          </div>

          {/* Bio & Execution Focus */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
              <FileText size={14} color="var(--accent-primary)" />
              <span>Trader Bio & Strategy Focus</span>
            </label>
            <textarea
              className="form-control"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Describe your market focus, prop journey, and goals..."
            />
          </div>

          {/* Philosophy & Mindset Motto */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
              <Quote size={14} color="var(--profit)" />
              <span>Core Philosophy & Discipline Motto</span>
            </label>
            <input
              type="text"
              className="form-control"
              value={philosophy}
              onChange={(e) => setPhilosophy(e.target.value)}
              placeholder="e.g. Giving up is not in the blood sir, it's not in the blood 🕊️"
            />

            {/* Motto Suggestion Chips */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingTop: '6px' }}>
              <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)' }}>
                Quick Presets:
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {MOTTO_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPhilosophy(preset)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '6px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '11px',
                      color: 'var(--text-secondary)',
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--accent-primary)';
                      e.currentTarget.style.color = 'var(--accent-primary)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-subtle)';
                      e.currentTarget.style.color = 'var(--text-secondary)';
                    }}
                  >
                    "{preset}"
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSaving}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Save size={15} />
              <span>{isSaving ? 'Saving Changes...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
