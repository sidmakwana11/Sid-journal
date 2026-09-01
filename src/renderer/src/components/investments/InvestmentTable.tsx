import React from 'react';
import { StockInvestment, TransactionType } from '../../types/investment';
import { calculateStockMetrics } from '../../utils/investmentStorage';
import { PlusCircle, MinusCircle, ExternalLink, Edit3, Trash2, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface InvestmentTableProps {
  stocks: StockInvestment[];
  onOpenDetails: (stock: StockInvestment) => void;
  onOpenAddTransaction: (stock: StockInvestment, type: TransactionType) => void;
  onEditStock: (stock: StockInvestment) => void;
  onDeleteStock: (id: string) => void;
}

export const InvestmentTable: React.FC<InvestmentTableProps> = ({
  stocks,
  onOpenDetails,
  onOpenAddTransaction,
  onEditStock,
  onDeleteStock
}) => {
  return (
    <div className="table-container">
      <table className="table" style={{ width: '100%', fontSize: '12px' }}>
        <thead>
          <tr>
            <th style={{ minWidth: '150px' }}>Stock / Asset</th>
            <th style={{ width: '90px' }}>Status</th>
            <th style={{ textAlign: 'right', minWidth: '90px' }}>Holdings</th>
            <th style={{ textAlign: 'right', minWidth: '100px' }}>Avg Buy</th>
            <th style={{ textAlign: 'right', minWidth: '100px' }}>CMP</th>
            <th style={{ textAlign: 'right', minWidth: '110px' }}>Current Value</th>
            <th style={{ textAlign: 'right', minWidth: '110px' }}>Invested</th>
            <th style={{ textAlign: 'right', minWidth: '120px' }}>Unrealized P&L</th>
            <th style={{ textAlign: 'right', minWidth: '110px' }}>Realized P&L</th>
            <th style={{ width: '130px', textAlign: 'center' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {stocks.map((stock) => {
            const metrics = calculateStockMetrics(stock);
            const isProfit = metrics.unrealizedPnl >= 0;
            const isRealizedProfit = metrics.realizedPnl >= 0;
            const currencySymbol = stock.currency === 'INR' ? '₹' : stock.currency === 'EUR' ? '€' : stock.currency === 'GBP' ? '£' : '$';

            return (
              <tr 
                key={stock.id}
                onClick={() => onOpenDetails(stock)}
                style={{ cursor: 'pointer' }}
              >
                {/* Stock Identification */}
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '6px',
                      background: 'var(--accent-primary-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--accent-primary)',
                      fontWeight: 800,
                      fontSize: '11px',
                      flexShrink: 0
                    }}>
                      {stock.symbol.slice(0, 3)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '13px' }}>
                        {stock.symbol}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', maxWidth: '140px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        {stock.name}
                      </div>
                    </div>
                  </div>
                </td>

                {/* Status Badge */}
                <td>
                  <span style={{
                    fontSize: '10px',
                    fontWeight: 800,
                    padding: '2px 7px',
                    borderRadius: '10px',
                    textTransform: 'uppercase',
                    background: metrics.status === 'active' ? 'var(--profit-subtle)' : metrics.status === 'partial' ? 'var(--warning-subtle)' : 'rgba(255, 255, 255, 0.08)',
                    color: metrics.status === 'active' ? 'var(--profit)' : metrics.status === 'partial' ? 'var(--warning)' : 'var(--text-muted)',
                    border: `1px solid ${metrics.status === 'active' ? 'var(--profit-border)' : metrics.status === 'partial' ? 'var(--warning-border)' : 'var(--border-subtle)'}`
                  }}>
                    {metrics.status === 'active' ? 'Active' : metrics.status === 'partial' ? 'Partial' : 'Closed'}
                  </span>
                </td>

                {/* Holdings */}
                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {metrics.holdingQty} <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>sh</span>
                </td>

                {/* Avg Buy Price */}
                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', fontWeight: 600 }}>
                  {currencySymbol}{metrics.avgBuyPrice.toFixed(2)}
                </td>

                {/* CMP */}
                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {currencySymbol}{stock.currentPrice.toFixed(2)}
                </td>

                {/* Current Value */}
                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {currencySymbol}{metrics.currentHoldingValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>

                {/* Invested Amount */}
                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                  {currencySymbol}{metrics.currentHoldingInvestedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>

                {/* Unrealized P&L */}
                <td style={{ textAlign: 'right' }}>
                  <div style={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 800,
                    color: isProfit ? 'var(--profit)' : 'var(--loss)'
                  }}>
                    {isProfit ? '+' : ''}{currencySymbol}{metrics.unrealizedPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: isProfit ? 'var(--profit)' : 'var(--loss)'
                  }}>
                    {isProfit ? '+' : ''}{metrics.unrealizedPnlPercent.toFixed(1)}%
                  </div>
                </td>

                {/* Realized P&L */}
                <td style={{ textAlign: 'right' }}>
                  {metrics.totalSoldQty > 0 ? (
                    <div style={{
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      color: isRealizedProfit ? 'var(--profit)' : 'var(--loss)'
                    }}>
                      {isRealizedProfit ? '+' : ''}{currencySymbol}{metrics.realizedPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  ) : (
                    <span style={{ color: 'var(--text-muted)' }}>-</span>
                  )}
                </td>

                {/* Actions */}
                <td style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    <button
                      onClick={() => onOpenAddTransaction(stock, 'BUY')}
                      className="btn btn-ghost"
                      style={{ padding: '4px 6px', color: 'var(--profit)' }}
                      title="Buy More Shares"
                    >
                      <PlusCircle size={14} />
                    </button>

                    {metrics.holdingQty > 0 && (
                      <button
                        onClick={() => onOpenAddTransaction(stock, 'SELL')}
                        className="btn btn-ghost"
                        style={{ padding: '4px 6px', color: 'var(--loss)' }}
                        title="Sell Shares"
                      >
                        <MinusCircle size={14} />
                      </button>
                    )}

                    <button
                      onClick={() => onOpenDetails(stock)}
                      className="btn btn-ghost"
                      style={{ padding: '4px 6px', color: 'var(--accent-primary)' }}
                      title="View Ledger"
                    >
                      <ExternalLink size={14} />
                    </button>

                    <button
                      onClick={() => onEditStock(stock)}
                      className="btn btn-ghost"
                      style={{ padding: '4px 6px', color: 'var(--text-secondary)' }}
                      title="Edit Stock"
                    >
                      <Edit3 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
