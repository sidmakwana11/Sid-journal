import React, { useState } from 'react';
import { formatCurrency, formatRMultiple, formatPercent } from '../../utils/formatters';

interface DataPoint {
  date: string;
  time: string;
  pnl: number;
  accumulated_pnl: number;
  r: number | null;
}

interface ProcessedDataPoint extends DataPoint {
  accumulated_r: number;
  accumulated_pct: number;
}

interface EquityChartProps {
  data: DataPoint[];
  height?: number;
}

export const EquityChart: React.FC<EquityChartProps> = ({ data, height = 240 }) => {
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; point: ProcessedDataPoint; index: number } | null>(null);
  const [metricMode, setMetricMode] = useState<'pnl' | 'r' | 'pct'>('pnl');

  if (!data || data.length === 0) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
        No closed trades available for equity curve.
      </div>
    );
  }

  // Calculate cumulative R and cumulative percent values
  let runningR = 0;
  const processedPoints: ProcessedDataPoint[] = data.map((d) => {
    runningR += d.r !== null && d.r !== undefined ? d.r : (d.pnl >= 0 ? 1 : -1);
    return {
      ...d,
      accumulated_r: Number(runningR.toFixed(2)),
      accumulated_pct: Number(((d.accumulated_pnl / 10000) * 100).toFixed(2))
    };
  });

  const getMetricValue = (point: ProcessedDataPoint) => {
    if (metricMode === 'r') return point.accumulated_r;
    if (metricMode === 'pct') return point.accumulated_pct;
    return point.accumulated_pnl;
  };

  const values = processedPoints.map(getMetricValue);
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(0, ...values);
  const range = maxVal - minVal === 0 ? 1 : maxVal - minVal;

  const width = 820;
  const paddingX = 50;
  const paddingY = 32;
  const chartW = width - paddingX * 2;
  const chartH = height - paddingY * 2;

  const getY = (val: number) => {
    return paddingY + chartH - ((val - minVal) / range) * chartH;
  };

  const getX = (index: number) => {
    if (processedPoints.length <= 1) return paddingX + chartW / 2;
    return paddingX + (index / (processedPoints.length - 1)) * chartW;
  };

  // Build SVG Path with smooth bezier curves
  const pointsCoords = processedPoints.map((p, i) => ({ x: getX(i), y: getY(getMetricValue(p)) }));
  
  let pathD = '';
  if (pointsCoords.length > 0) {
    pathD = `M ${pointsCoords[0].x} ${pointsCoords[0].y}`;
    for (let i = 1; i < pointsCoords.length; i++) {
      const prev = pointsCoords[i - 1];
      const curr = pointsCoords[i];
      const cpX = (prev.x + curr.x) / 2;
      pathD += ` C ${cpX} ${prev.y}, ${cpX} ${curr.y}, ${curr.x} ${curr.y}`;
    }
  }

  const zeroY = getY(0);
  const lastPoint = pointsCoords[pointsCoords.length - 1];
  const areaD = `${pathD} L ${lastPoint.x} ${zeroY} L ${pointsCoords[0].x} ${zeroY} Z`;

  const latestVal = getMetricValue(processedPoints[processedPoints.length - 1]);
  const isPositiveOverall = latestVal >= 0;
  const strokeColor = isPositiveOverall ? '#10b981' : '#f43f5e';
  const gradId = `equityGrad_${metricMode}`;

  return (
    <div style={{ position: 'relative', width: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Metric Mode Switcher Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginBottom: '8px', gap: '4px' }}>
        {[
          { id: 'pnl', label: 'Net P&L ($)' },
          { id: 'r', label: 'R-Multiple' },
          { id: 'pct', label: 'Growth (%)' }
        ].map(m => (
          <button
            key={m.id}
            onClick={() => setMetricMode(m.id as any)}
            style={{
              padding: '3px 9px',
              fontSize: '11px',
              fontWeight: 700,
              borderRadius: 'var(--radius-sm)',
              border: '1px solid',
              borderColor: metricMode === m.id ? 'var(--accent-primary)' : 'var(--border-color)',
              background: metricMode === m.id ? 'var(--accent-primary-subtle)' : 'var(--bg-input)',
              color: metricMode === m.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div style={{ position: 'relative', width: '100%', height }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: '100%', overflow: 'visible' }}
          onMouseLeave={() => setHoveredPoint(null)}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.32" />
              <stop offset="60%" stopColor={strokeColor} stopOpacity="0.06" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
            </linearGradient>
            <filter id="glowFilter" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor={strokeColor} floodOpacity="0.45" />
            </filter>
          </defs>

          {/* Zero baseline */}
          <line
            x1={paddingX}
            y1={zeroY}
            x2={width - paddingX}
            y2={zeroY}
            stroke="var(--border-color)"
            strokeDasharray="4 4"
            strokeWidth="1.5"
          />
          <text
            x={paddingX - 10}
            y={zeroY + 4}
            fill="var(--text-muted)"
            fontSize="10"
            textAnchor="end"
            fontFamily="var(--font-mono)"
            fontWeight="700"
          >
            0
          </text>

          {/* Max & Min Y Labels */}
          <text
            x={paddingX - 10}
            y={getY(maxVal) + 4}
            fill="var(--profit)"
            fontSize="10"
            textAnchor="end"
            fontFamily="var(--font-mono)"
            fontWeight="700"
          >
            {metricMode === 'pnl' ? formatCurrency(maxVal) : metricMode === 'r' ? `${maxVal.toFixed(1)}R` : `${maxVal.toFixed(1)}%`}
          </text>
          {minVal < 0 && (
            <text
              x={paddingX - 10}
              y={getY(minVal) + 4}
              fill="var(--loss)"
              fontSize="10"
              textAnchor="end"
              fontFamily="var(--font-mono)"
              fontWeight="700"
            >
              {metricMode === 'pnl' ? formatCurrency(minVal) : metricMode === 'r' ? `${minVal.toFixed(1)}R` : `${minVal.toFixed(1)}%`}
            </text>
          )}

          {/* Area fill */}
          <path d={areaD} fill={`url(#${gradId})`} />

          {/* Smooth spline curve stroke */}
          <path
            d={pathD}
            fill="none"
            stroke={strokeColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#glowFilter)"
          />

          {/* Hover Crosshair Vertical Line */}
          {hoveredPoint && (
            <line
              x1={hoveredPoint.x}
              y1={paddingY}
              x2={hoveredPoint.x}
              y2={height - paddingY}
              stroke="var(--text-muted)"
              strokeOpacity="0.4"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          )}

          {/* Data Points */}
          {processedPoints.map((p, idx) => {
            const cx = getX(idx);
            const cy = getY(getMetricValue(p));
            const isHovered = hoveredPoint && hoveredPoint.index === idx;
            const isLatest = idx === processedPoints.length - 1;

            return (
              <g key={idx}>
                {isLatest && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r="8"
                    fill={strokeColor}
                    opacity="0.25"
                    style={{ animation: 'pulseRadar 2s infinite' }}
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 6 : isLatest ? 4.5 : 3}
                  fill={isHovered ? strokeColor : "var(--bg-card)"}
                  stroke={p.pnl >= 0 ? 'var(--profit)' : 'var(--loss)'}
                  strokeWidth={isHovered ? 3 : 2}
                  style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                  onMouseEnter={() => setHoveredPoint({ x: cx, y: cy, point: p, index: idx })}
                />
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip Card */}
        {hoveredPoint && (
          <div
            style={{
              position: 'absolute',
              left: `${(hoveredPoint.x / width) * 100}%`,
              top: `${(hoveredPoint.y / height) * 100}%`,
              transform: 'translate(-50%, -125%)',
              background: 'var(--bg-modal)',
              border: '1px solid var(--border-card)',
              backdropFilter: 'blur(14px)',
              borderRadius: 'var(--radius-md)',
              padding: '9px 14px',
              pointerEvents: 'none',
              boxShadow: 'var(--shadow-lg)',
              zIndex: 10,
              whiteSpace: 'nowrap',
              animation: 'fadeIn 0.1s ease-out'
            }}
          >
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '3px' }}>
              Trade #{hoveredPoint.index + 1} · {hoveredPoint.point.date} {hoveredPoint.point.time}
            </div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: hoveredPoint.point.accumulated_pnl >= 0 ? 'var(--profit)' : 'var(--loss)', fontFamily: 'var(--font-mono)' }}>
              {metricMode === 'pnl'
                ? `Equity: ${formatCurrency(hoveredPoint.point.accumulated_pnl)}`
                : metricMode === 'r'
                ? `Total Return: ${formatRMultiple(hoveredPoint.point.accumulated_r)}`
                : `Growth: ${formatPercent(hoveredPoint.point.accumulated_pct)}`}
            </div>
            <div style={{ fontSize: '11px', color: hoveredPoint.point.pnl >= 0 ? 'var(--profit)' : 'var(--loss)', marginTop: '2px', fontWeight: 600 }}>
              Trade Result: {formatCurrency(hoveredPoint.point.pnl)} {hoveredPoint.point.r !== null ? `(${formatRMultiple(hoveredPoint.point.r)})` : ''}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
