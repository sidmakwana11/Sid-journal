import React, { useState } from 'react';
import { formatCurrency } from '../../utils/formatters';

interface PnLDay {
  date: string;
  pnl: number;
  count: number;
  wins: number;
  losses: number;
}

interface PnLBarChartProps {
  data: PnLDay[];
  height?: number;
}

export const PnLBarChart: React.FC<PnLBarChartProps> = ({ data, height = 220 }) => {
  const [hoveredBar, setHoveredBar] = useState<PnLDay | null>(null);

  if (!data || data.length === 0) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
        No daily P&L data available.
      </div>
    );
  }

  // Display the last 30 trading days
  const recentData = data.slice(-30);
  const maxAbsPnl = Math.max(10, ...recentData.map(d => Math.abs(d.pnl)));

  return (
    <div style={{ position: 'relative', width: '100%', height, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '5px', paddingBottom: '24px', position: 'relative' }}>
        {/* Zero baseline horizontal line */}
        <div style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: '50%',
          borderTop: '1px dashed var(--border-color)',
          zIndex: 1
        }} />

        {recentData.map((day, idx) => {
          const isProfitable = day.pnl >= 0;
          const barHeightPercent = Math.min(48, (Math.abs(day.pnl) / maxAbsPnl) * 48);
          const isHovered = hoveredBar?.date === day.date;

          return (
            <div
              key={idx}
              style={{
                flex: 1,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                position: 'relative',
                cursor: 'pointer'
              }}
              onMouseEnter={() => setHoveredBar(day)}
              onMouseLeave={() => setHoveredBar(null)}
            >
              <div
                style={{
                  width: '75%',
                  minWidth: '5px',
                  maxWidth: '22px',
                  height: `${Math.max(6, barHeightPercent)}%`,
                  borderRadius: isProfitable ? '4px 4px 0 0' : '0 0 4px 4px',
                  background: isProfitable 
                    ? isHovered ? 'var(--profit-hover)' : 'linear-gradient(180deg, var(--profit) 0%, var(--profit-hover) 100%)' 
                    : isHovered ? 'var(--loss-hover)' : 'linear-gradient(180deg, var(--loss) 0%, var(--loss-hover) 100%)',
                  boxShadow: isHovered ? isProfitable ? '0 0 12px var(--profit-glow)' : '0 0 12px var(--loss-glow)' : 'none',
                  transform: isProfitable ? `translateY(-50%)` : `translateY(50%)`,
                  transition: 'all 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
                  zIndex: 2
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Date Labels under chart */}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
        <span>{recentData[0]?.date}</span>
        <span>{recentData[Math.floor(recentData.length / 2)]?.date}</span>
        <span>{recentData[recentData.length - 1]?.date}</span>
      </div>

      {/* Floating Tooltip Card */}
      {hoveredBar && (
        <div
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            background: 'var(--bg-modal)',
            border: '1px solid var(--border-card)',
            backdropFilter: 'blur(14px)',
            borderRadius: 'var(--radius-md)',
            padding: '8px 14px',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 10,
            animation: 'fadeIn 0.1s ease-out'
          }}
        >
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>{hoveredBar.date}</div>
          <div style={{ fontSize: '14px', fontWeight: 800, color: hoveredBar.pnl >= 0 ? 'var(--profit)' : 'var(--loss)', fontFamily: 'var(--font-mono)' }}>
            {formatCurrency(hoveredBar.pnl)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            {hoveredBar.count} trades ({hoveredBar.wins}W · {hoveredBar.losses}L)
          </div>
        </div>
      )}
    </div>
  );
};
