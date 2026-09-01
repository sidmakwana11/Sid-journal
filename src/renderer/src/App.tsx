import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { NotesPage } from './pages/NotesPage';
import { TradesPage } from './pages/TradesPage';
import { CalendarPage } from './pages/CalendarPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { StrategiesPage } from './pages/StrategiesPage';
import { PersonalAccountsPage } from './pages/PersonalAccountsPage';
import { FundedAccountsPage } from './pages/FundedAccountsPage';
import { InvestmentsPage } from './pages/InvestmentsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TradeAddModal } from './components/trades/TradeAddModal';
import { TradeReviewModal } from './components/trades/TradeReviewModal';
import { useAccount } from './context/AccountContext';

export const App: React.FC = () => {
  const { selectedTarget, globalRefreshKey, triggerGlobalRefresh } = useAccount();

  // Restore saved active tab on refresh/reload (default: 'dashboard')
  const [currentTab, setCurrentTabState] = useState<string>(() => {
    try {
      return localStorage.getItem('app_active_tab') || 'dashboard';
    } catch {
      return 'dashboard';
    }
  });

  const setCurrentTab = (tab: string) => {
    setCurrentTabState(tab);
    try {
      localStorage.setItem('app_active_tab', tab);
    } catch (e) {
      console.error('Failed to save active tab:', e);
    }
  };

  const [unreviewedCount, setUnreviewedCount] = useState<number>(0);
  const [isAddTradeOpen, setIsAddTradeOpen] = useState<boolean>(false);
  const [activeReviewTradeId, setActiveReviewTradeId] = useState<string | null>(null);

  // Poll/fetch unreviewed trade count
  useEffect(() => {
    if (!window.tradingJournal) return;

    const fetchUnreviewed = async () => {
      try {
        let accId: string | undefined;
        let phaseId: string | undefined;
        if (selectedTarget.type === 'personal') accId = selectedTarget.accountId;
        if (selectedTarget.type === 'phase') phaseId = selectedTarget.phaseId;

        const res = await window.tradingJournal.trades.getAll({
          accountId: accId,
          fundedPhaseId: phaseId,
          reviewStatus: 'unreviewed',
          limit: 1000
        });
        setUnreviewedCount(res.total);
      } catch (err) {
        console.error('Error getting unreviewed count:', err);
      }
    };

    fetchUnreviewed();
  }, [selectedTarget, globalRefreshKey]);

  const handleReviewFirstUnreviewed = async () => {
    if (!window.tradingJournal) return;
    let accId: string | undefined;
    let phaseId: string | undefined;
    if (selectedTarget.type === 'personal') accId = selectedTarget.accountId;
    if (selectedTarget.type === 'phase') phaseId = selectedTarget.phaseId;

    const res = await window.tradingJournal.trades.getAll({
      accountId: accId,
      fundedPhaseId: phaseId,
      reviewStatus: 'unreviewed',
      limit: 1
    });

    if (res.trades.length > 0) {
      setActiveReviewTradeId(res.trades[0].id);
    } else {
      alert('All trades have been reviewed!');
    }
  };

  const renderActivePage = () => {
    switch (currentTab) {
      case 'dashboard':
        return <DashboardPage onNavigateTab={setCurrentTab} />;
      case 'profile':
        return <ProfilePage />;
      case 'notes':
        return <NotesPage />;
      case 'trades':
        return <TradesPage onOpenAddTrade={() => setIsAddTradeOpen(true)} />;
      case 'calendar':
        return <CalendarPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'strategies':
        return <StrategiesPage />;
      case 'investments':
        return <InvestmentsPage />;
      case 'personal':
        return <PersonalAccountsPage />;
      case 'funded':
        return <FundedAccountsPage />;
      case 'settings':
        return <SettingsPage onNavigateTab={setCurrentTab} />;
      default:
        return <DashboardPage onNavigateTab={setCurrentTab} />;
    }
  };

  return (
    <div className="app-container">
      {/* Navigation Sidebar */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        unreviewedCount={unreviewedCount}
        onOpenAddTrade={() => setIsAddTradeOpen(true)}
      />

      {/* Main Content Area */}
      <main className="main-content">
        {renderActivePage()}
      </main>

      {/* Global Add Trade Modal */}
      {isAddTradeOpen && (
        <TradeAddModal
          isOpen={isAddTradeOpen}
          onClose={() => setIsAddTradeOpen(false)}
          onSaved={() => triggerGlobalRefresh()}
        />
      )}

      {/* Global Trade Review Modal */}
      {activeReviewTradeId && (
        <TradeReviewModal
          isOpen={Boolean(activeReviewTradeId)}
          onClose={() => setActiveReviewTradeId(null)}
          tradeId={activeReviewTradeId}
          onTradeSaved={() => triggerGlobalRefresh()}
          onNavigateTrade={(newId) => setActiveReviewTradeId(newId)}
        />
      )}
    </div>
  );
};
