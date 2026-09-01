import { PropAccountStatus } from '../types';

export interface PropStatusConfig {
  key: PropAccountStatus;
  label: string;
  shortLabel: string;
  badgeClass: string;
  color: string;
  bg: string;
  border: string;
}

export const PROP_STATUS_OPTIONS: PropStatusConfig[] = [
  {
    key: 'evaluation',
    label: 'Evaluation (Challenge)',
    shortLabel: 'EVALUATION',
    badgeClass: 'badge-amber',
    color: 'var(--warning, #f59e0b)',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.3)'
  },
  {
    key: 'phase1_passed',
    label: 'Phase 1 Passed',
    shortLabel: 'PHASE 1 PASSED',
    badgeClass: 'badge-profit',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.12)',
    border: 'rgba(16, 185, 129, 0.3)'
  },
  {
    key: 'phase2_passed',
    label: 'Phase 2 Passed',
    shortLabel: 'PHASE 2 PASSED',
    badgeClass: 'badge-profit',
    color: '#06b6d4',
    bg: 'rgba(6, 182, 212, 0.12)',
    border: 'rgba(6, 182, 212, 0.3)'
  },
  {
    key: 'live_funded',
    label: 'Live Funded',
    shortLabel: 'LIVE FUNDED',
    badgeClass: 'badge-profit',
    color: '#8b5cf6',
    bg: 'rgba(139, 92, 246, 0.12)',
    border: 'rgba(139, 92, 246, 0.3)'
  },
  {
    key: 'failed',
    label: 'Failed',
    shortLabel: 'FAILED',
    badgeClass: 'badge-loss',
    color: 'var(--loss, #ef4444)',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.35)'
  }
];

export function normalizePropStatus(status?: string | null): PropAccountStatus {
  if (!status) return 'evaluation';
  const s = status.toLowerCase().trim();
  if (s === 'failed' || s === 'fail' || s === 'breached') return 'failed';
  if (s === 'phase1_passed' || s === 'phase 1 passed' || s === 'phase 1' || s === 'p1_passed' || s === 'passed') return 'phase1_passed';
  if (s === 'phase2_passed' || s === 'phase 2 passed' || s === 'phase 2' || s === 'p2_passed') return 'phase2_passed';
  if (s === 'live_funded' || s === 'funded' || s === 'live funded' || s === 'live') return 'live_funded';
  if (s === 'evaluation' || s === 'challenge' || s === 'active' || s === 'eval') return 'evaluation';
  return 'evaluation';
}

export function getPropStatusConfig(status?: string | null): PropStatusConfig {
  const norm = normalizePropStatus(status);
  const found = PROP_STATUS_OPTIONS.find(o => o.key === norm);
  return found || PROP_STATUS_OPTIONS[0];
}

export function isPropFailed(status?: string | null, isRuleBreached?: boolean): boolean {
  if (isRuleBreached) return true;
  if (!status) return false;
  return normalizePropStatus(status) === 'failed';
}
