import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  variant?: 'default' | 'profit' | 'loss' | 'neutral' | 'amber';
  tooltip?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'default',
  tooltip
}) => {
  let valueColor = 'var(--text-primary)';
  let borderColor = 'var(--border-card)';
  let iconBg = 'rgba(255, 255, 255, 0.05)';
  let iconColor = 'var(--text-secondary)';
  let topGlow = 'transparent';

  if (variant === 'profit') {
    valueColor = 'var(--profit)';
    borderColor = 'var(--profit-border)';
    iconBg = 'var(--profit-subtle)';
    iconColor = 'var(--profit)';
    topGlow = 'linear-gradient(90deg, transparent, var(--profit), transparent)';
  } else if (variant === 'loss') {
    valueColor = 'var(--loss)';
    borderColor = 'var(--loss-border)';
    iconBg = 'var(--loss-subtle)';
    iconColor = 'var(--loss)';
    topGlow = 'linear-gradient(90deg, transparent, var(--loss), transparent)';
  } else if (variant === 'amber') {
    valueColor = 'var(--warning)';
    borderColor = 'var(--warning-border)';
    iconBg = 'var(--warning-subtle)';
    iconColor = 'var(--warning)';
    topGlow = 'linear-gradient(90deg, transparent, var(--warning), transparent)';
  }

  return (
    <div 
      className="card" 
      style={{ 
        borderColor: variant !== 'default' ? borderColor : undefined,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        padding: '20px 22px'
      }}
      title={tooltip}
    >
      {/* Top Ambient Glow Strip */}
      {topGlow !== 'transparent' && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '2px',
          background: topGlow,
          opacity: 0.8
        }} />
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
          {title}
        </span>
        {Icon && (
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            backgroundColor: iconBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: iconColor,
            border: `1px solid ${variant !== 'default' ? borderColor : 'rgba(255,255,255,0.06)'}`,
            boxShadow: variant === 'profit' ? '0 0 10px rgba(16, 185, 129, 0.2)' : variant === 'loss' ? '0 0 10px rgba(244, 63, 94, 0.2)' : 'none'
          }}>
            <Icon size={16} strokeWidth={2.2} />
          </div>
        )}
      </div>

      <div>
        <div style={{
          fontSize: '24px',
          fontWeight: 800,
          color: valueColor,
          fontFamily: 'var(--font-mono)',
          letterSpacing: '-0.03em',
          lineHeight: 1.1
        }}>
          {value}
        </div>
        {subtitle && (
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '6px', fontWeight: 500 }}>
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};
