import React from 'react';
import { Shield, AlertTriangle, CheckCircle2, TrendingUp, Calendar, AlertOctagon } from 'lucide-react';
import { FundedPhase } from '../../types';
import { formatCurrency, formatPercent } from '../../utils/formatters';

interface PhaseRiskGaugesProps {
  phase: FundedPhase;
}

export const PhaseRiskGauges: React.FC<PhaseRiskGaugesProps> = ({ phase }) => {
  const startingBal = Number(phase.starting_balance);
  const currentBal = Number(phase.current_balance ?? startingBal);
  const netPnl = Number(phase.net_pnl ?? 0);

  // Profit target calculations
  const profitTargetAmt = Number(phase.profit_target_amount || 0);
  const profitProgress = phase.profit_progress_percent ?? (profitTargetAmt > 0 ? (netPnl / profitTargetAmt) * 100 : 0);
  const profitRemaining = phase.profit_remaining ?? Math.max(0, profitTargetAmt - netPnl);

  // Daily loss calculations
  const maxDailyLoss = Number(phase.max_daily_loss_amount || 0);
  const dailyLossUsed = Number(phase.daily_loss_used || 0);
  const dailyLossRemaining = phase.daily_loss_remaining ?? Math.max(0, maxDailyLoss - dailyLossUsed);
  const dailyLossUsedPercent = maxDailyLoss > 0 ? (dailyLossUsed / maxDailyLoss) * 100 : 0;

  // Overall loss calculations
  const maxOverallLoss = Number(phase.max_overall_loss_amount || 0);
  const maxLossUsed = Number(phase.max_loss_used || 0);
  const maxLossRemaining = phase.max_loss_remaining ?? Math.max(0, maxOverallLoss - maxLossUsed);
  const maxLossUsedPercent = maxOverallLoss > 0 ? (maxLossUsed / maxOverallLoss) * 100 : 0;

  const isDailyWarning = dailyLossUsedPercent >= 70;
  const isMaxLossWarning = maxLossUsedPercent >= 70;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* 4 Overview Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
        <div className="card" style={{ padding: '16px 18px', background: 'var(--bg-card)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Current Balance
          </div>
          <div className="mono" style={{ fontSize: '20px', fontWeight: 800, marginTop: '6px', color: 'var(--text-primary)' }}>
            ${currentBal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '11px', color: netPnl >= 0 ? 'var(--profit)' : 'var(--loss)', marginTop: '4px', fontWeight: 700 }}>
            {formatCurrency(netPnl)} ({formatPercent((netPnl / startingBal) * 100)})
          </div>
        </div>

        <div className="card" style={{ padding: '16px 18px', background: 'var(--bg-card)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Profit Target
          </div>
          <div className="mono" style={{ fontSize: '20px', fontWeight: 800, color: 'var(--profit)', marginTop: '6px' }}>
            ${profitTargetAmt.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Target Bal: <strong>${(startingBal + profitTargetAmt).toLocaleString()}</strong> (${profitRemaining.toLocaleString()} left)
          </div>
        </div>

        <div className="card" style={{ padding: '16px 18px', background: 'var(--bg-card)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Max Overall Loss
          </div>
          <div className="mono" style={{ fontSize: '20px', fontWeight: 800, color: isMaxLossWarning ? 'var(--loss)' : 'var(--warning)', marginTop: '6px' }}>
            ${maxOverallLoss.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Floor Bal: <strong>${(startingBal - maxOverallLoss).toLocaleString()}</strong> (${maxLossRemaining.toLocaleString()} buffer)
          </div>
        </div>

        <div className="card" style={{ padding: '16px 18px', background: 'var(--bg-card)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Daily Loss Limit
          </div>
          <div className="mono" style={{ fontSize: '20px', fontWeight: 800, color: isDailyWarning ? 'var(--loss)' : 'var(--accent-primary)', marginTop: '6px' }}>
            ${maxDailyLoss.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            ${dailyLossRemaining.toLocaleString()} buffer today
          </div>
        </div>
      </div>

      {/* Progress Bars Section */}
      <div className="card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '18px', background: 'var(--bg-card)' }}>
        <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', letterSpacing: '0.06em' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Shield size={14} color="var(--accent-primary)" />
            <span>Prop Firm Phase Compliance & Risk Rules</span>
          </div>
          {(isDailyWarning || isMaxLossWarning) && (
            <span style={{ color: 'var(--loss)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 700 }}>
              <AlertTriangle size={13} /> Risk Threshold Alert
            </span>
          )}
        </div>

        {/* 1. Profit Target Progress */}
        {profitTargetAmt > 0 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Profit Target Progress:</span>
              <span className="mono" style={{ fontWeight: 800, color: 'var(--profit)' }}>
                ${netPnl.toLocaleString()} / ${profitTargetAmt.toLocaleString()} ({profitProgress.toFixed(1)}%)
              </span>
            </div>
            <div style={{ height: '10px', backgroundColor: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)', position: 'relative' }}>
              <div style={{
                width: `${Math.min(100, Math.max(0, profitProgress))}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #059669 0%, #10b981 100%)',
                borderRadius: '6px',
                boxShadow: '0 0 10px rgba(16, 185, 129, 0.5)',
                transition: 'width 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
              }} />
            </div>
          </div>
        )}

        {/* 2. Daily Loss Limit Gauge */}
        {maxDailyLoss > 0 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Daily Loss Limit Used Today:</span>
              <span className="mono" style={{ fontWeight: 800, color: isDailyWarning ? 'var(--loss)' : 'var(--warning)' }}>
                ${dailyLossUsed.toLocaleString()} / ${maxDailyLoss.toLocaleString()} ({dailyLossUsedPercent.toFixed(1)}%)
              </span>
            </div>
            <div style={{ height: '10px', backgroundColor: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
              <div style={{
                width: `${Math.min(100, dailyLossUsedPercent)}%`,
                height: '100%',
                background: isDailyWarning ? 'linear-gradient(90deg, #f43f5e 0%, #be123c 100%)' : 'linear-gradient(90deg, #d97706 0%, #f59e0b 100%)',
                borderRadius: '6px',
                boxShadow: isDailyWarning ? '0 0 10px rgba(244, 63, 94, 0.5)' : 'none',
                transition: 'width 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
              }} />
            </div>
          </div>
        )}

        {/* 3. Maximum Overall Loss Limit Gauge */}
        {maxOverallLoss > 0 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Maximum Overall Drawdown Used:</span>
              <span className="mono" style={{ fontWeight: 800, color: isMaxLossWarning ? 'var(--loss)' : 'var(--accent-primary)' }}>
                ${maxLossUsed.toLocaleString()} / ${maxOverallLoss.toLocaleString()} ({maxLossUsedPercent.toFixed(1)}%)
              </span>
            </div>
            <div style={{ height: '10px', backgroundColor: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
              <div style={{
                width: `${Math.min(100, maxLossUsedPercent)}%`,
                height: '100%',
                background: isMaxLossWarning ? 'linear-gradient(90deg, #f43f5e 0%, #be123c 100%)' : 'linear-gradient(90deg, #2563eb 0%, #3b82f6 100%)',
                borderRadius: '6px',
                boxShadow: isMaxLossWarning ? '0 0 10px rgba(244, 63, 94, 0.5)' : 'none',
                transition: 'width 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
              }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
