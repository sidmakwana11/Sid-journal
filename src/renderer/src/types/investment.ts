export type TransactionType = 'BUY' | 'SELL';

export interface InvestmentTransaction {
  id: string;
  type: TransactionType;
  date: string; // YYYY-MM-DD
  quantity: number;
  price: number;
  fees?: number;
  notes?: string;
  createdAt: string;
}

export interface StockInvestment {
  id: string;
  symbol: string; // e.g. "AAPL", "NVDA", "RELIANCE"
  name: string;   // e.g. "Apple Inc."
  category?: string; // e.g. "Technology", "Financials", "Index ETF"
  currency?: string; // e.g. "USD", "INR", "EUR", "GBP"
  currentPrice: number; // Current Market Price per share for live unrealized P&L
  targetPrice?: number;
  stopLoss?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  transactions: InvestmentTransaction[];
}

export interface StockComputedMetrics {
  totalBoughtQty: number;
  totalSoldQty: number;
  holdingQty: number;
  avgBuyPrice: number;
  avgSellPrice: number;
  totalInvestedAmount: number; // Total historically spent on buys
  currentHoldingInvestedAmount: number; // holdingQty * avgBuyPrice
  currentHoldingValue: number; // holdingQty * currentPrice
  realizedPnl: number; // Profit/loss from sold portions
  realizedPnlPercent: number;
  unrealizedPnl: number; // Profit/loss on remaining holdings
  unrealizedPnlPercent: number;
  totalPnl: number; // realized + unrealized
  totalPnlPercent: number;
  status: 'active' | 'partial' | 'closed';
  firstBuyDate: string;
  lastSellDate?: string;
  lastActivityDate: string;
}

export interface PortfolioSummaryStats {
  totalInvestedCapital: number;
  currentPortfolioValue: number;
  totalRealizedPnl: number;
  totalRealizedPnlPercent: number;
  totalUnrealizedPnl: number;
  totalUnrealizedPnlPercent: number;
  netOverallPnl: number;
  netOverallPnlPercent: number;
  totalStocksCount: number;
  activeHoldingsCount: number;
  closedPositionsCount: number;
}
