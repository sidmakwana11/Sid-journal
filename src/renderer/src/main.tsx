import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { ThemeProvider } from './context/ThemeContext';
import { AccountProvider } from './context/AccountContext';
import { createMockTradingJournalAPI } from './api/mockApi';
import './index.css';

// Ensure window.tradingJournal is always available (Electron IPC or browser fallback)
if (typeof window !== 'undefined' && !(window as any).tradingJournal) {
  console.log('[App Boot] Electron IPC not detected; initializing browser localStorage API bridge.');
  (window as any).tradingJournal = createMockTradingJournalAPI();
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <AccountProvider>
        <App />
      </AccountProvider>
    </ThemeProvider>
  </React.StrictMode>
);
