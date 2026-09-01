import React from 'react';
import { StockInvestment, TransactionType } from '../../types/investment';
import { calculateStockMetrics } from '../../utils/investmentStorage';
import { 
  TrendingUp, 
  PlusCircle, 
  MinusCircle, 
  ExternalLink, 
  MoreVertical, 
  Edit3, 
  Trash2,
  Layers,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

interface InvestmentCardProps {
  stock: StockInvestment;
  onOpenDetails: (stock: StockInvestment) => void;
  onOpenAddTransaction: (stock: StockInvestment, type: TransactionType) => void;
  onEditStock: (stock: StockInvestment) => void;
  onDeleteStock: (id: string) => void;
}

export const InvestmentCard: React.FC<InvestmentCardProps> = ({
  stock,
  onOpenDetails,
  onOpenAddTransaction,
  onEditStock,
  onDeleteStock
}) => {
  const metrics = calculateStockMetrics(stock);
  const isProfit = metrics.unrealizedPnl >= 0;
  const isRealizedProfit = metrics.realizedPnl >= 0;
  const currencySymbol = stock.currency === 'INR' ? '₹' : stock.currency === 'EUR' ? '€' : stock.currency === 'GBP' ? '£' : '$';

  return (
    <div 
      className="card" 
      style={{
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        border: metrics.status === 'active' ? '1px solid var(--border-card)' : '1px solid var(--border-color)'
      }}
      onClick={() => onOpenDetails(stock)}
    >
      {/* Top Header: Symbol, Name, Category & Status */}
      <div>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, var(--accent-primary-subtle) 0%, transparent 100%)',
              border: '1px solid var(--border-hover)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-primary)',
              fontWeight: 800,
              fontSize: '13px',
              flexShrink: 0
            }}>
              {stock.symbol.slice(0, 3)}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                  {stock.symbol}
                </span>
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
                  {metrics.status === 'active' ? 'Holding' : metrics.status === 'partial' ? 'Partial Exit' : 'Closed'}
                </span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px', maxWidth: '170px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                {stock.name} • {stock.category || 'Stock'}
              </div>
            </div>
          </div>

          {/* Unrealized PnL badge */}
          <div style={{ textAlign: 'right' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '13px',
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              color: isProfit ? 'var(--profit)' : 'var(--loss)',
              background: isProfit ? 'var(--profit-subtle)' : 'var(--loss-subtle)',
              padding: '3px 8px',
              borderRadius: '6px',
              border: `1px solid ${isProfit ? 'var(--profit-border)' : 'var(--loss-border)'}`
            }}>
              {isProfit ? <ArrowUpRight size={13} strokeWidth={2.5} /> : <ArrowDownRight size={13} strokeWidth={2.5} />}
              <span>{isProfit ? '+' : ''}{metrics.unrealizedPnlPercent.toFixed(1)}%</span>
            </div>
            <div style={{ fontSize: '11px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: isProfit ? 'var(--profit)' : 'var(--loss)', marginTop: '2px' }}>
              {isProfit ? '+' : ''}{currencySymbol}{metrics.unrealizedPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        {/* 2x2 Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '8px',
          background: 'var(--bg-card-alt)',
          padding: '10px 12px',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-subtle)',
          marginBottom: '14px',
          fontSize: '12px'
        }}>
          <div>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
              Holdings
            </span>
            <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
              {metrics.holdingQty} shares
            </div>
          </div>

          <div>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
              Avg Buy Price
            </span>
            <div style={{ fontWeight: 800, color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
              {currencySymbol}{metrics.avgBuyPrice.toFixed(2)}
            </div>
          </div>

          <div>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
              CMP
            </span>
            <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
              {currencySymbol}{stock.currentPrice.toFixed(2)}
            </div>
          </div>

          <div>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
              Holding Value
            </span>
            <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
              {currencySymbol}{metrics.currentHoldingValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        {/* Realized PnL Note if any sold */}
        {metrics.totalSoldQty > 0 && (
          <div style={{
            fontSize: '11px',
            color: 'var(--text-secondary)',
            marginBottom: '12px',
            display: 'flex',
            justifyContent: 'space-between',
            padding: '0 4px'
          }}>
            <span>Realized Booked Gain:</span>
            <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', color: isRealizedProfit ? 'var(--profit)' : 'var(--loss)' }}>
              {isRealizedProfit ? '+' : ''}{currencySymbol}{metrics.realizedPnl.toFixed(2)} ({isRealizedProfit ? '+' : ''}{metrics.realizedPnlPercent.toFixed(1)}%)
            </span>
          </div>
        )}
      </div>

      {/* Action Footer */}
      <div 
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '12px',
          borderTop: '1px solid var(--border-subtle)',
          gap: '8px'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={() => onOpenAddTransaction(stock, 'BUY')}
            className="btn btn-ghost"
            style={{
              fontSize: '11px',
              padding: '5px 10px',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--profit)',
              background: 'var(--profit-subtle)',
              border: '1px solid var(--profit-border)'
            }}
            title="Add Quantity / Buy More"
          >
            <PlusCircle size={13} />
            <span>Buy</span>
          </button>

          {metrics.holdingQty > 0 && (
            <button
              onClick={() => onOpenAddTransaction(stock, 'SELL')}
              className="btn btn-ghost"
              style={{
                fontSize: '11px',
                padding: '5px 10px',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--loss)',
                background: 'var(--loss-subtle)',
                border: '1px solid var(--loss-border)'
              }}
              title="Sell Shares / Record Exit"
            >
              <MinusCircle size={13} />
              <span>Sell</span>
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            onClick={() => onEditStock(stock)}
            className="btn btn-ghost"
            style={{ padding: '5px 8px', borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)' }}
            title="Edit Stock"
          >
            <Edit3 size={13} />
          </button>

          <button
            onClick={() => onOpenDetails(stock)}
            className="btn btn-ghost"
            style={{ padding: '5px 8px', borderRadius: 'var(--radius-sm)', color: 'var(--accent-primary)' }}
            title="View Details & Ledger"
          >
            <ExternalLink size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};
