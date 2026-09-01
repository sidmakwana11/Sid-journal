import { StockInvestment, InvestmentTransaction, StockComputedMetrics, PortfolioSummaryStats } from '../types/investment';

const STORAGE_KEY = 'sid_journal_stock_investments_v1';

export function calculateStockMetrics(stock: StockInvestment): StockComputedMetrics {
  const transactions = [...(stock.transactions || [])].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  let totalBoughtQty = 0;
  let totalBoughtCost = 0;
  let totalSoldQty = 0;
  let totalSoldRevenue = 0;
  let realizedPnl = 0;
  let totalSoldCostBasis = 0;

  let firstBuyDate = transactions.find(t => t.type === 'BUY')?.date || stock.createdAt?.split('T')[0] || '';
  let lastSellDate: string | undefined = undefined;
  let lastActivityDate = transactions.length > 0 ? transactions[transactions.length - 1].date : stock.createdAt?.split('T')[0] || '';

  // FIFO / Weighted Average calculation as transactions occurred
  let currentRunningQty = 0;
  let currentRunningCostBasis = 0; // Total cost of currently held shares

  for (const tx of transactions) {
    if (tx.type === 'BUY') {
      const qty = Number(tx.quantity) || 0;
      const price = Number(tx.price) || 0;
      const fees = Number(tx.fees) || 0;
      const totalCost = (qty * price) + fees;

      totalBoughtQty += qty;
      totalBoughtCost += totalCost;

      currentRunningQty += qty;
      currentRunningCostBasis += totalCost;
    } else if (tx.type === 'SELL') {
      const qty = Number(tx.quantity) || 0;
      const price = Number(tx.price) || 0;
      const fees = Number(tx.fees) || 0;
      const grossRevenue = qty * price;
      const netRevenue = grossRevenue - fees;

      totalSoldQty += qty;
      totalSoldRevenue += netRevenue;
      lastSellDate = tx.date;

      // Average buy price of the currently held batch prior to this sell
      const avgCostPerSharePrior = currentRunningQty > 0 ? (currentRunningCostBasis / currentRunningQty) : (stock.currentPrice || 0);
      const costBasisOfSoldShares = qty * avgCostPerSharePrior;

      totalSoldCostBasis += costBasisOfSoldShares;
      const pnlForThisSell = netRevenue - costBasisOfSoldShares;
      realizedPnl += pnlForThisSell;

      currentRunningQty = Math.max(0, currentRunningQty - qty);
      currentRunningCostBasis = Math.max(0, currentRunningCostBasis - costBasisOfSoldShares);
    }
  }

  const holdingQty = Math.max(0, totalBoughtQty - totalSoldQty);
  const avgBuyPrice = totalBoughtQty > 0 ? (totalBoughtCost / totalBoughtQty) : 0;
  const avgSellPrice = totalSoldQty > 0 ? (totalSoldRevenue / totalSoldQty) : 0;

  const currentHoldingInvestedAmount = holdingQty * avgBuyPrice;
  const currentPrice = Number(stock.currentPrice) || avgBuyPrice;
  const currentHoldingValue = holdingQty * currentPrice;
  const unrealizedPnl = currentHoldingValue - currentHoldingInvestedAmount;

  const realizedPnlPercent = totalSoldCostBasis > 0 ? (realizedPnl / totalSoldCostBasis) * 100 : 0;
  const unrealizedPnlPercent = currentHoldingInvestedAmount > 0 ? (unrealizedPnl / currentHoldingInvestedAmount) * 100 : 0;
  
  const totalPnl = realizedPnl + unrealizedPnl;
  const totalBaseCost = totalSoldCostBasis + currentHoldingInvestedAmount;
  const totalPnlPercent = totalBaseCost > 0 ? (totalPnl / totalBaseCost) * 100 : 0;

  let status: 'active' | 'partial' | 'closed' = 'active';
  if (holdingQty <= 0.0001 && totalSoldQty > 0) {
    status = 'closed';
  } else if (totalSoldQty > 0 && holdingQty > 0.0001) {
    status = 'partial';
  } else {
    status = 'active';
  }

  return {
    totalBoughtQty,
    totalSoldQty,
    holdingQty,
    avgBuyPrice,
    avgSellPrice,
    totalInvestedAmount: totalBoughtCost,
    currentHoldingInvestedAmount,
    currentHoldingValue,
    realizedPnl,
    realizedPnlPercent,
    unrealizedPnl,
    unrealizedPnlPercent,
    totalPnl,
    totalPnlPercent,
    status,
    firstBuyDate,
    lastSellDate,
    lastActivityDate
  };
}

export function calculatePortfolioSummary(stocks: StockInvestment[]): PortfolioSummaryStats {
  let totalInvestedCapital = 0;
  let currentPortfolioValue = 0;
  let totalRealizedPnl = 0;
  let totalSoldCostBasis = 0;
  let totalUnrealizedPnl = 0;
  let activeHoldingsCount = 0;
  let closedPositionsCount = 0;

  for (const stock of stocks) {
    const metrics = calculateStockMetrics(stock);
    if (metrics.status === 'closed') {
      closedPositionsCount++;
    } else {
      activeHoldingsCount++;
      totalInvestedCapital += metrics.currentHoldingInvestedAmount;
      currentPortfolioValue += metrics.currentHoldingValue;
      totalUnrealizedPnl += metrics.unrealizedPnl;
    }
    totalRealizedPnl += metrics.realizedPnl;
    // Calculate cost basis of sold shares for realized percentage
    const soldCost = metrics.totalSoldQty * metrics.avgBuyPrice;
    totalSoldCostBasis += soldCost;
  }

  const totalRealizedPnlPercent = totalSoldCostBasis > 0 ? (totalRealizedPnl / totalSoldCostBasis) * 100 : 0;
  const totalUnrealizedPnlPercent = totalInvestedCapital > 0 ? (totalUnrealizedPnl / totalInvestedCapital) * 100 : 0;
  const netOverallPnl = totalRealizedPnl + totalUnrealizedPnl;
  const totalBase = totalInvestedCapital + totalSoldCostBasis;
  const netOverallPnlPercent = totalBase > 0 ? (netOverallPnl / totalBase) * 100 : 0;

  return {
    totalInvestedCapital,
    currentPortfolioValue,
    totalRealizedPnl,
    totalRealizedPnlPercent,
    totalUnrealizedPnl,
    totalUnrealizedPnlPercent,
    netOverallPnl,
    netOverallPnlPercent,
    totalStocksCount: stocks.length,
    activeHoldingsCount,
    closedPositionsCount
  };
}

export function getInvestments(): StockInvestment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return [];
  } catch (err) {
    console.error('Failed to load stock investments from localStorage:', err);
    return [];
  }
}

export function saveInvestments(stocks: StockInvestment[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stocks));
  } catch (err) {
    console.error('Failed to save stock investments to localStorage:', err);
  }
}

export function createStockInvestment(data: {
  symbol: string;
  name: string;
  category?: string;
  currency?: string;
  currentPrice?: number;
  targetPrice?: number;
  stopLoss?: number;
  notes?: string;
  initialBuy?: {
    date: string;
    quantity: number;
    price: number;
    fees?: number;
    notes?: string;
  };
}): StockInvestment {
  const stocks = getInvestments();
  const id = 'stock_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
  const now = new Date().toISOString();

  const buyPrice = data.initialBuy?.price || data.currentPrice || 0;
  const cmp = data.currentPrice || buyPrice;

  const transactions: InvestmentTransaction[] = [];
  if (data.initialBuy && data.initialBuy.quantity > 0) {
    transactions.push({
      id: 'tx_' + Date.now() + '_init',
      type: 'BUY',
      date: data.initialBuy.date || now.split('T')[0],
      quantity: Number(data.initialBuy.quantity),
      price: Number(data.initialBuy.price),
      fees: Number(data.initialBuy.fees || 0),
      notes: data.initialBuy.notes || 'Initial purchase',
      createdAt: now
    });
  }

  const newStock: StockInvestment = {
    id,
    symbol: data.symbol.trim().toUpperCase(),
    name: data.name.trim() || data.symbol.trim().toUpperCase(),
    category: data.category?.trim() || 'General',
    currency: data.currency || 'USD',
    currentPrice: Number(cmp),
    targetPrice: data.targetPrice ? Number(data.targetPrice) : undefined,
    stopLoss: data.stopLoss ? Number(data.stopLoss) : undefined,
    notes: data.notes?.trim() || '',
    createdAt: now,
    updatedAt: now,
    transactions
  };

  stocks.unshift(newStock);
  saveInvestments(stocks);
  return newStock;
}

export function updateStockInvestment(id: string, updates: Partial<Omit<StockInvestment, 'id' | 'transactions' | 'createdAt'>>): StockInvestment | null {
  const stocks = getInvestments();
  const index = stocks.findIndex(s => s.id === id);
  if (index === -1) return null;

  stocks[index] = {
    ...stocks[index],
    ...updates,
    updatedAt: new Date().toISOString()
  };

  saveInvestments(stocks);
  return stocks[index];
}

export function deleteStockInvestment(id: string): void {
  const stocks = getInvestments();
  const filtered = stocks.filter(s => s.id !== id);
  saveInvestments(filtered);
}

export function addTransactionToStock(
  stockId: string,
  txData: {
    type: 'BUY' | 'SELL';
    date: string;
    quantity: number;
    price: number;
    fees?: number;
    notes?: string;
  }
): StockInvestment | null {
  const stocks = getInvestments();
  const index = stocks.findIndex(s => s.id === stockId);
  if (index === -1) return null;

  const now = new Date().toISOString();
  const newTx: InvestmentTransaction = {
    id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    type: txData.type,
    date: txData.date || now.split('T')[0],
    quantity: Number(txData.quantity),
    price: Number(txData.price),
    fees: Number(txData.fees || 0),
    notes: txData.notes?.trim() || '',
    createdAt: now
  };

  stocks[index].transactions = [...(stocks[index].transactions || []), newTx];
  stocks[index].updatedAt = now;

  saveInvestments(stocks);
  return stocks[index];
}

export function updateStockTransaction(
  stockId: string,
  txId: string,
  updates: Partial<Omit<InvestmentTransaction, 'id' | 'createdAt'>>
): StockInvestment | null {
  const stocks = getInvestments();
  const stockIndex = stocks.findIndex(s => s.id === stockId);
  if (stockIndex === -1) return null;

  const txIndex = stocks[stockIndex].transactions.findIndex(t => t.id === txId);
  if (txIndex === -1) return null;

  stocks[stockIndex].transactions[txIndex] = {
    ...stocks[stockIndex].transactions[txIndex],
    ...updates
  };
  stocks[stockIndex].updatedAt = new Date().toISOString();

  saveInvestments(stocks);
  return stocks[stockIndex];
}

export function deleteStockTransaction(stockId: string, txId: string): StockInvestment | null {
  const stocks = getInvestments();
  const stockIndex = stocks.findIndex(s => s.id === stockId);
  if (stockIndex === -1) return null;

  stocks[stockIndex].transactions = stocks[stockIndex].transactions.filter(t => t.id !== txId);
  stocks[stockIndex].updatedAt = new Date().toISOString();

  saveInvestments(stocks);
  return stocks[stockIndex];
}

export function updateStockCurrentPrice(stockId: string, newPrice: number): StockInvestment | null {
  return updateStockInvestment(stockId, { currentPrice: Number(newPrice) });
}

export function exportInvestmentsJson(): string {
  const stocks = getInvestments();
  return JSON.stringify(stocks, null, 2);
}

export function importInvestmentsJson(jsonString: string): { success: boolean; count?: number; error?: string } {
  try {
    const data = JSON.parse(jsonString);
    if (!Array.isArray(data)) {
      return { success: false, error: 'Invalid format: Expected an array of stock investments.' };
    }
    // Basic validation
    const validStocks = data.filter(item => item && item.id && item.symbol && Array.isArray(item.transactions));
    if (validStocks.length === 0 && data.length > 0) {
      return { success: false, error: 'File did not contain valid stock investment objects.' };
    }
    saveInvestments(validStocks);
    return { success: true, count: validStocks.length };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to parse JSON file' };
  }
}

export function exportInvestmentsCsv(): string {
  const stocks = getInvestments();
  const rows: string[] = [];

  // Header
  rows.push([
    'Symbol',
    'Stock Name',
    'Category',
    'Currency',
    'Status',
    'Total Bought Qty',
    'Total Sold Qty',
    'Holding Qty',
    'Avg Buy Price',
    'Current Market Price',
    'Holding Invested Cost',
    'Current Holding Value',
    'Realized PnL',
    'Unrealized PnL',
    'Total PnL',
    'Tx Count'
  ].map(h => `"${h}"`).join(','));

  for (const s of stocks) {
    const m = calculateStockMetrics(s);
    rows.push([
      s.symbol,
      s.name,
      s.category || 'General',
      s.currency || 'USD',
      m.status.toUpperCase(),
      m.totalBoughtQty,
      m.totalSoldQty,
      m.holdingQty,
      m.avgBuyPrice.toFixed(2),
      s.currentPrice.toFixed(2),
      m.currentHoldingInvestedAmount.toFixed(2),
      m.currentHoldingValue.toFixed(2),
      m.realizedPnl.toFixed(2),
      m.unrealizedPnl.toFixed(2),
      m.totalPnl.toFixed(2),
      s.transactions.length
    ].map(v => `"${v}"`).join(','));
  }

  return rows.join('\n');
}
