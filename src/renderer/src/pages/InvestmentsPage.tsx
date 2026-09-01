import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, 
  TrendingUp, 
  DollarSign, 
  PieChart, 
  Search, 
  LayoutGrid, 
  Table as TableIcon, 
  Download, 
  Upload, 
  FileText, 
  Layers, 
  Filter, 
  RefreshCw,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  Check
} from 'lucide-react';
import { StockInvestment, TransactionType } from '../types/investment';
import { 
  getInvestments, 
  calculatePortfolioSummary, 
  calculateStockMetrics,
  deleteStockInvestment,
  exportInvestmentsJson,
  exportInvestmentsCsv,
  importInvestmentsJson,
  createStockInvestment
} from '../utils/investmentStorage';
import { InvestmentModal } from '../components/investments/InvestmentModal';
import { AddTransactionModal } from '../components/investments/AddTransactionModal';
import { InvestmentDetailModal } from '../components/investments/InvestmentDetailModal';
import { InvestmentCard } from '../components/investments/InvestmentCard';
import { InvestmentTable } from '../components/investments/InvestmentTable';
import { MetricCard } from '../components/common/MetricCard';

export const InvestmentsPage: React.FC = () => {
  const [stocks, setStocks] = useState<StockInvestment[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'partial' | 'closed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('value_desc');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Modals state
  const [isAddStockOpen, setIsAddStockOpen] = useState(false);
  const [stockToEdit, setStockToEdit] = useState<StockInvestment | null>(null);
  const [selectedStockForDetail, setSelectedStockForDetail] = useState<StockInvestment | null>(null);
  const [transactionModalState, setTransactionModalState] = useState<{
    isOpen: boolean;
    stock: StockInvestment | null;
    type: TransactionType;
  }>({
    isOpen: false,
    stock: null,
    type: 'BUY'
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load stocks on mount
  const refreshStocks = () => {
    const loaded = getInvestments();
    setStocks(loaded);

    // If detail modal is open, refresh that stock's reference too
    if (selectedStockForDetail) {
      const updated = loaded.find(s => s.id === selectedStockForDetail.id);
      setSelectedStockForDetail(updated || null);
    }
  };

  useEffect(() => {
    refreshStocks();
  }, []);

  // Compute portfolio summary metrics
  const portfolioSummary = useMemo(() => {
    return calculatePortfolioSummary(stocks);
  }, [stocks]);

  // Extract unique categories for filter dropdown
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    stocks.forEach(s => {
      if (s.category) set.add(s.category);
    });
    return Array.from(set).sort();
  }, [stocks]);

  // Filter and sort stocks
  const filteredStocks = useMemo(() => {
    return stocks
      .filter(stock => {
        const matchesSearch = 
          stock.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
          stock.name.toLowerCase().includes(searchQuery.toLowerCase());

        if (!matchesSearch) return false;

        const metrics = calculateStockMetrics(stock);
        if (statusFilter !== 'all' && metrics.status !== statusFilter) {
          return false;
        }

        if (categoryFilter !== 'all' && stock.category !== categoryFilter) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const metricsA = calculateStockMetrics(a);
        const metricsB = calculateStockMetrics(b);

        if (sortBy === 'value_desc') {
          return metricsB.currentHoldingValue - metricsA.currentHoldingValue;
        }
        if (sortBy === 'value_asc') {
          return metricsA.currentHoldingValue - metricsB.currentHoldingValue;
        }
        if (sortBy === 'pnl_desc') {
          return metricsB.unrealizedPnl - metricsA.unrealizedPnl;
        }
        if (sortBy === 'pnl_asc') {
          return metricsA.unrealizedPnl - metricsB.unrealizedPnl;
        }
        if (sortBy === 'symbol_asc') {
          return a.symbol.localeCompare(b.symbol);
        }
        if (sortBy === 'date_desc') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        return 0;
      });
  }, [stocks, searchQuery, statusFilter, categoryFilter, sortBy]);

  // Counts for status tabs
  const statusCounts = useMemo(() => {
    let active = 0;
    let partial = 0;
    let closed = 0;

    stocks.forEach(s => {
      const m = calculateStockMetrics(s);
      if (m.status === 'active') active++;
      if (m.status === 'partial') partial++;
      if (m.status === 'closed') closed++;
    });

    return { all: stocks.length, active, partial, closed };
  }, [stocks]);

  // Handle Export CSV
  const handleExportCsv = () => {
    const csvContent = exportInvestmentsCsv();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Stock_Investments_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle Export JSON Backup
  const handleExportJson = () => {
    const jsonContent = exportInvestmentsJson();
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Stock_Investments_Backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle Import JSON
  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        const res = importInvestmentsJson(text);
        if (res.success) {
          alert(`Successfully imported ${res.count} stock investments!`);
          refreshStocks();
        } else {
          alert(`Import failed: ${res.error}`);
        }
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Load starter sample data if requested
  const handleLoadSampleData = () => {
    if (stocks.length > 0 && !confirm('This will add demo stock data (Apple, Nvidia, Microsoft) to your portfolio. Proceed?')) {
      return;
    }

    createStockInvestment({
      symbol: 'AAPL',
      name: 'Apple Inc.',
      category: 'Technology',
      currency: 'USD',
      currentPrice: 228.50,
      targetPrice: 260.00,
      notes: 'Strong ecosystem, Services growth, AI device upgrade cycle.',
      initialBuy: {
        date: '2026-01-15',
        quantity: 50,
        price: 185.20,
        fees: 0,
        notes: 'Initial allocation'
      }
    });

    createStockInvestment({
      symbol: 'NVDA',
      name: 'NVIDIA Corporation',
      category: 'Semiconductors',
      currency: 'USD',
      currentPrice: 132.80,
      targetPrice: 160.00,
      notes: 'Data center GPU dominance, Blackwell architecture transition.',
      initialBuy: {
        date: '2026-02-10',
        quantity: 100,
        price: 110.40,
        fees: 0,
        notes: 'Bought breakout'
      }
    });

    createStockInvestment({
      symbol: 'MSFT',
      name: 'Microsoft Corporation',
      category: 'Technology',
      currency: 'USD',
      currentPrice: 445.00,
      targetPrice: 500.00,
      notes: 'Azure cloud growth and enterprise AI copilot integration.',
      initialBuy: {
        date: '2026-03-01',
        quantity: 25,
        price: 405.60,
        fees: 0,
        notes: 'Long-term core position'
      }
    });

    refreshStocks();
  };

  const handleOpenAddStock = () => {
    setStockToEdit(null);
    setIsAddStockOpen(true);
  };

  const handleEditStock = (stock: StockInvestment) => {
    setStockToEdit(stock);
    setIsAddStockOpen(true);
  };

  const handleOpenAddTransaction = (stock: StockInvestment, type: TransactionType) => {
    setTransactionModalState({
      isOpen: true,
      stock,
      type
    });
  };

  const handleDeleteStock = (id: string) => {
    if (confirm('Delete this stock investment and all associated transactions?')) {
      deleteStockInvestment(id);
      refreshStocks();
    }
  };

  const isUnrealizedProfit = portfolioSummary.totalUnrealizedPnl >= 0;
  const isRealizedProfit = portfolioSummary.totalRealizedPnl >= 0;
  const isNetProfit = portfolioSummary.netOverallPnl >= 0;

  return (
    <div className="page-body">
      {/* Hidden File Input for JSON Backup Import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImportJson}
        accept=".json"
        style={{ display: 'none' }}
      />

      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              Stock Investments
            </h1>
            <span style={{
              fontSize: '11px',
              fontWeight: 800,
              padding: '3px 8px',
              borderRadius: '12px',
              background: 'var(--accent-primary-subtle)',
              color: 'var(--accent-primary)',
              border: '1px solid var(--border-hover)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              Private Portfolio
            </span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '3px' }}>
            Personally track stock holdings, multi-lot buys, partial profit booking, and real-time portfolio performance.
          </p>
        </div>

        {/* Header Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Backup / Export Actions */}
          <button
            onClick={handleExportCsv}
            disabled={stocks.length === 0}
            className="btn btn-secondary"
            style={{ fontSize: '12px', padding: '8px 12px' }}
            title="Export CSV Spreadsheet"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleExportJson}
            disabled={stocks.length === 0}
            className="btn btn-secondary"
            style={{ fontSize: '12px', padding: '8px 12px' }}
            title="Export JSON Backup"
          >
            <FileText size={14} />
            <span>Backup JSON</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn btn-secondary"
            style={{ fontSize: '12px', padding: '8px 12px' }}
            title="Restore from JSON Backup"
          >
            <Upload size={14} />
            <span>Restore</span>
          </button>

          <button
            onClick={handleOpenAddStock}
            className="btn btn-primary"
            style={{ fontSize: '13px', padding: '9px 18px', gap: '8px' }}
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>Add Investment</span>
          </button>
        </div>
      </div>

      {/* Top 5 Metric Cards (Portfolio Summary) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px', marginBottom: '22px' }}>
        <MetricCard
          title="Portfolio Value"
          value={`$${portfolioSummary.currentPortfolioValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`${portfolioSummary.activeHoldingsCount} active stock holding${portfolioSummary.activeHoldingsCount === 1 ? '' : 's'}`}
          icon={DollarSign}
          variant="default"
        />

        <MetricCard
          title="Invested Capital"
          value={`$${portfolioSummary.totalInvestedCapital.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle="Active holding cost basis"
          icon={Layers}
          variant="neutral"
        />

        <MetricCard
          title="Unrealized P&L"
          value={`${isUnrealizedProfit ? '+' : ''}$${portfolioSummary.totalUnrealizedPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`${isUnrealizedProfit ? '+' : ''}${portfolioSummary.totalUnrealizedPnlPercent.toFixed(1)}% on active holdings`}
          icon={TrendingUp}
          variant={isUnrealizedProfit ? 'profit' : 'loss'}
        />

        <MetricCard
          title="Realized P&L"
          value={`${isRealizedProfit ? '+' : ''}$${portfolioSummary.totalRealizedPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`${isRealizedProfit ? '+' : ''}${portfolioSummary.totalRealizedPnlPercent.toFixed(1)}% profit booked`}
          icon={PieChart}
          variant={isRealizedProfit ? 'profit' : 'loss'}
        />

        <MetricCard
          title="Total Net Return"
          value={`${isNetProfit ? '+' : ''}$${portfolioSummary.netOverallPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`${isNetProfit ? '+' : ''}${portfolioSummary.netOverallPnlPercent.toFixed(1)}% combined return`}
          icon={Sparkles}
          variant={isNetProfit ? 'profit' : 'loss'}
        />
      </div>

      {/* Filter and Control Bar */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '14px 16px',
        marginBottom: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px'
      }}>
        {/* Top Filter Row: Search + Status Tabs + View Mode */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap' }}>
          
          {/* Search Input */}
          <div style={{ position: 'relative', minWidth: '240px', flex: '1 1 240px' }}>
            <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search by Symbol (e.g. AAPL) or Name..."
              className="input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '34px', fontSize: '13px' }}
            />
          </div>

          {/* Status Tabs */}
          <div style={{
            display: 'flex',
            background: 'var(--bg-input)',
            padding: '3px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)',
            gap: '2px'
          }}>
            <button
              onClick={() => setStatusFilter('all')}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: statusFilter === 'all' ? 700 : 500,
                background: statusFilter === 'all' ? 'var(--accent-primary)' : 'transparent',
                color: statusFilter === 'all' ? '#fff' : 'var(--text-secondary)'
              }}
            >
              All ({statusCounts.all})
            </button>

            <button
              onClick={() => setStatusFilter('active')}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: statusFilter === 'active' ? 700 : 500,
                background: statusFilter === 'active' ? 'var(--profit)' : 'transparent',
                color: statusFilter === 'active' ? '#fff' : 'var(--text-secondary)'
              }}
            >
              Holdings ({statusCounts.active})
            </button>

            <button
              onClick={() => setStatusFilter('partial')}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: statusFilter === 'partial' ? 700 : 500,
                background: statusFilter === 'partial' ? 'var(--warning)' : 'transparent',
                color: statusFilter === 'partial' ? '#fff' : 'var(--text-secondary)'
              }}
            >
              Partial Exit ({statusCounts.partial})
            </button>

            <button
              onClick={() => setStatusFilter('closed')}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: statusFilter === 'closed' ? 700 : 500,
                background: statusFilter === 'closed' ? 'var(--text-secondary)' : 'transparent',
                color: statusFilter === 'closed' ? '#fff' : 'var(--text-secondary)'
              }}
            >
              Closed ({statusCounts.closed})
            </button>
          </div>

          {/* View Mode Toggle */}
          <div style={{
            display: 'flex',
            background: 'var(--bg-input)',
            padding: '3px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)'
          }}>
            <button
              onClick={() => setViewMode('grid')}
              className="btn btn-ghost"
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm)',
                background: viewMode === 'grid' ? 'var(--accent-primary-subtle)' : 'transparent',
                color: viewMode === 'grid' ? 'var(--accent-primary)' : 'var(--text-secondary)'
              }}
              title="Grid View"
            >
              <LayoutGrid size={15} />
            </button>

            <button
              onClick={() => setViewMode('table')}
              className="btn btn-ghost"
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm)',
                background: viewMode === 'table' ? 'var(--accent-primary-subtle)' : 'transparent',
                color: viewMode === 'table' ? 'var(--accent-primary)' : 'var(--text-secondary)'
              }}
              title="Table View"
            >
              <TableIcon size={15} />
            </button>
          </div>
        </div>

        {/* Secondary Filter Row: Category & Sort Dropdowns */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {availableCategories.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                  Sector:
                </span>
                <select
                  className="input"
                  style={{ width: 'auto', padding: '5px 10px', fontSize: '12px' }}
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">All Sectors</option>
                  {availableCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
              Sort By:
            </span>
            <select
              className="input"
              style={{ width: 'auto', padding: '5px 10px', fontSize: '12px' }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="value_desc">Holding Value (High to Low)</option>
              <option value="value_asc">Holding Value (Low to High)</option>
              <option value="pnl_desc">Unrealized P&L (High to Low)</option>
              <option value="pnl_asc">Unrealized P&L (Low to High)</option>
              <option value="symbol_asc">Symbol (A-Z)</option>
              <option value="date_desc">Recently Added</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Stock Content View */}
      {stocks.length === 0 ? (
        /* Empty State */
        <div style={{
          padding: '60px 20px',
          textAlign: 'center',
          background: 'var(--bg-card)',
          border: '1px dashed var(--border-color)',
          borderRadius: 'var(--radius-xl)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '16px'
        }}>
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, var(--accent-primary-subtle) 0%, transparent 100%)',
            border: '1px solid var(--border-hover)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-primary)'
          }}>
            <TrendingUp size={28} />
          </div>

          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
              No Stock Investments Added Yet
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', maxWidth: '460px', margin: '4px auto 0' }}>
              Start tracking your stock portfolio. Add your first stock purchase, log multiple buy lots, track partial exits, and monitor your profit & loss.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
            <button onClick={handleOpenAddStock} className="btn btn-primary" style={{ padding: '10px 20px', fontSize: '13px' }}>
              <Plus size={16} strokeWidth={2.5} />
              <span>Add Your First Stock</span>
            </button>

            <button onClick={handleLoadSampleData} className="btn btn-secondary" style={{ padding: '10px 18px', fontSize: '13px' }}>
              <Sparkles size={15} color="var(--accent-primary)" />
              <span>Load Sample Stocks</span>
            </button>
          </div>
        </div>
      ) : filteredStocks.length === 0 ? (
        /* Filter Empty State */
        <div style={{
          padding: '40px 20px',
          textAlign: 'center',
          background: 'var(--bg-card)',
          border: '1px dashed var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          color: 'var(--text-secondary)',
          fontSize: '13px'
        }}>
          No stocks match your active search or filter criteria.
          <div style={{ marginTop: '10px' }}>
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setCategoryFilter('all');
              }}
              className="btn btn-ghost"
              style={{ fontSize: '12px', color: 'var(--accent-primary)' }}
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid Cards View */
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '16px'
        }}>
          {filteredStocks.map(stock => (
            <InvestmentCard
              key={stock.id}
              stock={stock}
              onOpenDetails={(s) => setSelectedStockForDetail(s)}
              onOpenAddTransaction={(s, type) => handleOpenAddTransaction(s, type)}
              onEditStock={(s) => handleEditStock(s)}
              onDeleteStock={(id) => handleDeleteStock(id)}
            />
          ))}
        </div>
      ) : (
        /* Table View */
        <InvestmentTable
          stocks={filteredStocks}
          onOpenDetails={(s) => setSelectedStockForDetail(s)}
          onOpenAddTransaction={(s, type) => handleOpenAddTransaction(s, type)}
          onEditStock={(s) => handleEditStock(s)}
          onDeleteStock={(id) => handleDeleteStock(id)}
        />
      )}

      {/* Add / Edit Stock Investment Modal */}
      {isAddStockOpen && (
        <InvestmentModal
          isOpen={isAddStockOpen}
          onClose={() => {
            setIsAddStockOpen(false);
            setStockToEdit(null);
          }}
          onSaved={refreshStocks}
          stockToEdit={stockToEdit}
        />
      )}

      {/* Add Buy / Sell Transaction Modal */}
      {transactionModalState.isOpen && (
        <AddTransactionModal
          isOpen={transactionModalState.isOpen}
          onClose={() => setTransactionModalState({ isOpen: false, stock: null, type: 'BUY' })}
          onSaved={refreshStocks}
          stock={transactionModalState.stock}
          initialType={transactionModalState.type}
        />
      )}

      {/* In-depth Stock Detail & Ledger Modal */}
      {selectedStockForDetail && (
        <InvestmentDetailModal
          isOpen={Boolean(selectedStockForDetail)}
          onClose={() => setSelectedStockForDetail(null)}
          stock={selectedStockForDetail}
          onEditStock={(s) => {
            setSelectedStockForDetail(null);
            handleEditStock(s);
          }}
          onOpenAddTransaction={(s, type) => handleOpenAddTransaction(s, type)}
          onRefresh={refreshStocks}
        />
      )}
    </div>
  );
};
