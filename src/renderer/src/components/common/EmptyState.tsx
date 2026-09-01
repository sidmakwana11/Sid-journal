import React from 'react';
import { LucideIcon, Inbox } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  action
}) => {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '56px 28px',
      textAlign: 'center',
      backgroundColor: 'var(--bg-card)',
      border: '1px dashed var(--border-color)',
      borderRadius: 'var(--radius-xl)',
      backdropFilter: 'blur(12px)',
      boxShadow: 'var(--shadow-sm)'
    }}>
      <div style={{
        width: '56px',
        height: '56px',
        borderRadius: '50%',
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(30, 41, 59, 0.5) 100%)',
        border: '1px solid rgba(59, 130, 246, 0.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--accent-primary)',
        marginBottom: '18px',
        boxShadow: '0 0 20px rgba(59, 130, 246, 0.2)'
      }}>
        <Icon size={26} strokeWidth={2} />
      </div>

      <h3 style={{
        fontSize: '16px',
        fontWeight: 800,
        color: 'var(--text-primary)',
        marginBottom: '8px',
        letterSpacing: '-0.02em'
      }}>
        {title}
      </h3>

      {description && (
        <p style={{
          fontSize: '13px',
          color: 'var(--text-secondary)',
          maxWidth: '440px',
          marginBottom: action ? '22px' : '0',
          lineHeight: 1.6
        }}>
          {description}
        </p>
      )}

      {action && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {action}
        </div>
      )}
    </div>
  );
};
