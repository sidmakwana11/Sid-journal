import React, { createContext, useContext, useState, useEffect } from 'react';
import { PersonalAccount, FundedAccount, FundedPhase } from '../types';

export type SelectedAccountType = 
  | { type: 'all' }
  | { type: 'aggregated' }
  | { type: 'personal'; accountId: string; account: PersonalAccount }
  | { type: 'phase'; phaseId: string; phase: FundedPhase; fundedAccount: FundedAccount };

interface AccountContextValue {
  personalAccounts: PersonalAccount[];
  fundedAccounts: FundedAccount[];
  selectedTarget: SelectedAccountType;
  setSelectedTarget: (target: SelectedAccountType) => void;
  isLoadingAccounts: boolean;
  refreshAccounts: () => Promise<void>;
  isSyncing: boolean;
  syncNow: () => Promise<void>;
  lastSyncMessage: string | null;
  globalRefreshKey: number;
  triggerGlobalRefresh: () => void;
}

const AccountContext = createContext<AccountContextValue | undefined>(undefined);

export const AccountProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [personalAccounts, setPersonalAccounts] = useState<PersonalAccount[]>([]);
  const [fundedAccounts, setFundedAccounts] = useState<FundedAccount[]>([]);
  
  // Restore active selected account/phase workspace from localStorage across reloads
  const [selectedTarget, setSelectedTargetState] = useState<SelectedAccountType>(() => {
    try {
      const saved = localStorage.getItem('app_selected_target');
      return saved ? JSON.parse(saved) : { type: 'all' };
    } catch {
      return { type: 'all' };
    }
  });

  const setSelectedTarget = (target: SelectedAccountType) => {
    setSelectedTargetState(target);
    try {
      localStorage.setItem('app_selected_target', JSON.stringify(target));
    } catch (e) {
      console.error('Failed to save selected target:', e);
    }
  };

  const [isLoadingAccounts, setIsLoadingAccounts] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);
  const [globalRefreshKey, setGlobalRefreshKey] = useState<number>(0);

  const triggerGlobalRefresh = () => {
    setGlobalRefreshKey(prev => prev + 1);
  };

  const refreshAccounts = async () => {
    try {
      if (!window.tradingJournal) return;
      setIsLoadingAccounts(true);
      const [personal, funded] = await Promise.all([
        window.tradingJournal.accounts.getPersonal(),
        window.tradingJournal.funded.getAccounts()
      ]);
      setPersonalAccounts(personal);
      setFundedAccounts(funded);
    } catch (err) {
      console.error('Failed to load accounts:', err);
    } finally {
      setIsLoadingAccounts(false);
    }
  };

  useEffect(() => {
    refreshAccounts();
  }, [globalRefreshKey]);

  // Real-time automatic listener for incoming MT5 sync events
  useEffect(() => {
    if (!window.tradingJournal?.mt5?.onTradesSynced) return;
    const unsubscribe = window.tradingJournal.mt5.onTradesSynced((data) => {
      console.log('[MT5 Realtime Sync Received]', data);
      triggerGlobalRefresh();
      refreshAccounts();
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const syncNow = async () => {
    if (isSyncing || !window.tradingJournal) return;
    setIsSyncing(true);
    setLastSyncMessage('Syncing... Checking MT5...');

    try {
      const connections = await window.tradingJournal.mt5.getConnections();
      if (connections.length === 0) {
        setLastSyncMessage('No MT5 connections configured.');
        return;
      }

      let activeAccId: string | undefined;
      let activePhaseId: string | undefined;

      if (selectedTarget.type === 'personal') {
        activeAccId = selectedTarget.accountId;
      } else if (selectedTarget.type === 'phase') {
        activePhaseId = selectedTarget.phaseId;
      }

      for (const conn of connections) {
        setLastSyncMessage(`Retrieving closed trades from ${conn.name}...`);
        const res = await window.tradingJournal.mt5.syncNow(conn.id, activeAccId, activePhaseId);
        if (res.status === 'SUCCESS') {
          setLastSyncMessage(`Sync Complete: ${res.trades_imported} new trades imported, ${res.duplicates_skipped} duplicates skipped.`);
        } else {
          setLastSyncMessage(`Sync Failed: ${res.message}`);
        }
      }

      await refreshAccounts();
      triggerGlobalRefresh();
    } catch (err: any) {
      setLastSyncMessage(`Sync Failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsSyncing(false);
      setTimeout(() => {
        setLastSyncMessage(null);
      }, 5000);
    }
  };

  return (
    <AccountContext.Provider
      value={{
        personalAccounts,
        fundedAccounts,
        selectedTarget,
        setSelectedTarget,
        isLoadingAccounts,
        refreshAccounts,
        isSyncing,
        syncNow,
        lastSyncMessage,
        globalRefreshKey,
        triggerGlobalRefresh
      }}
    >
      {children}
    </AccountContext.Provider>
  );
};

export const useAccount = (): AccountContextValue => {
  const context = useContext(AccountContext);
  if (!context) {
    throw new Error('useAccount must be used within an AccountProvider');
  }
  return context;
};
