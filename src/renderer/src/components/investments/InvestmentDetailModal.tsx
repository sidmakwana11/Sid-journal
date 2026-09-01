import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { StockInvestment, InvestmentTransaction, TransactionType } from '../../types/investment';
import { calculateStockMetrics, deleteStockInvestment, deleteStockTransaction, updateStockCurrentPrice } from '../../utils/investmentStorage';
import { 
  TrendingUp, 
  PlusCircle, 
  MinusCircle, 
  Edit3, 
  Trash2, 
  DollarSign, 
  Calendar, 
  Target, 
  ShieldAlert, 
  Layers, 
  ArrowUpRight, 
  ArrowDownRight,
  Clock,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';

interface InvestmentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  stock: StockInvestment | null;
  onEditStock: (stock: StockInvestment) => void;
  onOpenAddTransaction: (stock: StockInvestment, type: TransactionType) => void;
  onRefresh: () => void;
}

export const InvestmentDetailModal: React.FC<InvestmentDetailModalProps> = ({
  isOpen,
  onClose,
  stock,
  onEditStock,
  onOpenAddTransaction,
  onRefresh
}) => {
  const [cmpInput, setCmpInput] = useState<string>('');
  const [isEditingCmp, setIsEditingCmp] = useState(false);

  if (!stock) return null;

  const metrics = calculateStockMetrics(stock);
  const currencySymbol = stock.currency === 'INR' ? '₹' : stock.currency === 'EUR' ? '€' : stock.currency === 'GBP' ? '£' : '$';

  const handleUpdateCmp = () => {
    const val = parseFloat(cmpInput);
    if (!isNaN(val) && val >= 0) {
      updateStockCurrentPrice(stock.id, val);
      setIsEditingCmp(false);
      onRefresh();
    }
  };

  const handleDeleteStock = () => {
    if (confirm(`Are you sure you want to delete ${stock.symbol} (${stock.name}) and all its transaction history?`)) {
      deleteStockInvestment(stock.id);
      onRefresh();
      onClose();
    }
  };

  const handleDeleteTx = (txId: string, tx: InvestmentTransaction) => {
    if (confirm(`Delete ${tx.type} transaction of ${tx.quantity} shares on ${tx.date}?`)) {
      deleteStockTransaction(stock.id, txId);
      onRefresh();
    }
  };

  const sortedTransactions = [...(stock.transactions || [])].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', paddingRight: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-primary-hover) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 800,
              fontSize: '14px',
              boxShadow: '0 4px 12px var(--accent-glow)'
            }}>
              {stock.symbol.slice(0, 3)}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                  {stock.symbol}
                </span>
                <span style={{
                  fontSize: '11px',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  background: metrics.status === 'active' ? 'var(--profit-subtle)' : metrics.status === 'partial' ? 'var(--warning-subtle)' : 'rgba(255, 255, 255, 0.08)',
                  color: metrics.status === 'active' ? 'var(--profit)' : metrics.status === 'partial' ? 'var(--warning)' : 'var(--text-muted)',
                  border: `1px solid ${metrics.status === 'active' ? 'var(--profit-border)' : metrics.status === 'partial' ? 'var(--warning-border)' : 'var(--border-subtle)'}`
                }}>
                  {metrics.status === 'active' ? 'Active Holding' : metrics.status === 'partial' ? 'Partial Exit' : 'Closed / Sold'}
                </span>
              </div>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                {stock.name} • {stock.category || 'Stock'}
              </span>
            </div>
          </div>

          {/* Quick Actions in Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => onOpenAddTransaction(stock, 'BUY')}
              className="btn btn-secondary"
              style={{ fontSize: '12px', padding: '6px 12px', color: 'var(--profit)' }}
              title="Add More Quantity"
            >
              <PlusCircle size={14} />
              <span>Buy More</span>
            </button>

            {metrics.holdingQty > 0 && (
              <button
                onClick={() => onOpenAddTransaction(stock, 'SELL')}
                className="btn btn-secondary"
                style={{ fontSize: '12px', padding: '6px 12px', color: 'var(--loss)' }}
                title="Sell / Exit Shares"
              >
                <MinusCircle size={14} />
                <span>Sell Shares</span>
              </button>
            )}

            <button
              onClick={() => onEditStock(stock)}
              className="btn btn-ghost"
              style={{ padding: '6px 10px', borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)' }}
              title="Edit Details"
            >
              <Edit3 size={15} />
            </button>

            <button
              onClick={handleDeleteStock}
              className="btn btn-ghost"
              style={{ padding: '6px 10px', borderRadius: 'var(--radius-sm)', color: 'var(--loss)' }}
              title="Delete Stock"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      }
      maxWidth="840px"
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            First Purchase: {metrics.firstBuyDate || 'N/A'} • Last Activity: {metrics.lastActivityDate || 'N/A'}
          </div>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Close
          </button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

        {/* Live CMP & Performance Bar */}
        <div style={{
          background: 'var(--bg-card-alt)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px'
        }}>
          {/* CMP Updater */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                Current Market Price (CMP)
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                {isEditingCmp ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="number"
                      step="any"
                      className="input"
                      style={{ width: '110px', padding: '4px 8px', fontSize: '14px', fontWeight: 700 }}
                      value={cmpInput}
                      onChange={(e) => setCmpInput(e.target.value)}
                      placeholder={stock.currentPrice.toString()}
                      autoFocus
                    />
                    <button onClick={handleUpdateCmp} className="btn btn-primary" style={{ padding: '5px 10px', fontSize: '11px' }}>
                      Save
                    </button>
                    <button onClick={() => setIsEditingCmp(false)} className="btn btn-ghost" style={{ padding: '5px 8px', fontSize: '11px' }}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '20px', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                      {currencySymbol}{stock.currentPrice.toFixed(2)}
                    </span>
                    <button
                      onClick={() => {
                        setCmpInput(stock.currentPrice.toString());
                        setIsEditingCmp(true);
                      }}
                      className="btn btn-ghost"
                      style={{ padding: '3px 6px', fontSize: '11px', color: 'var(--accent-primary)' }}
                      title="Update CMP"
                    >
                      <Edit3 size={12} />
                      <span>Update</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Targets / SL if any */}
          {(stock.targetPrice || stock.stopLoss) && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12px' }}>
              {stock.targetPrice && (
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Target: </span>
                  <span style={{ fontWeight: 800, color: 'var(--profit)', fontFamily: 'var(--font-mono)' }}>
                    {currencySymbol}{stock.targetPrice.toFixed(2)}
                  </span>
                </div>
              )}
              {stock.stopLoss && (
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Stop Loss: </span>
                  <span style={{ fontWeight: 800, color: 'var(--loss)', fontFamily: 'var(--font-mono)' }}>
                    {currencySymbol}{stock.stopLoss.toFixed(2)}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 6 Key Performance Metric Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
          {/* Holding Quantity */}
          <div className="card" style={{ padding: '12px 14px' }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase' }}>
              Holdings Quantity
            </span>
            <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
              {metrics.holdingQty} <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>shares</span>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Total Bought: {metrics.totalBoughtQty} | Sold: {metrics.totalSoldQty}
            </div>
          </div>

          {/* Average Buy Price */}
          <div className="card" style={{ padding: '12px 14px' }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase' }}>
              Avg Buy Price
            </span>
            <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
              {currencySymbol}{metrics.avgBuyPrice.toFixed(2)}
            </div>
            {metrics.totalSoldQty > 0 && (
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Avg Sell: {currencySymbol}{metrics.avgSellPrice.toFixed(2)}
              </div>
            )}
          </div>

          {/* Current Invested Capital */}
          <div className="card" style={{ padding: '12px 14px' }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase' }}>
              Invested (Active)
            </span>
            <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
              {currencySymbol}{metrics.currentHoldingInvestedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Total Deployed: {currencySymbol}{metrics.totalInvestedAmount.toFixed(2)}
            </div>
          </div>

          {/* Current Market Value */}
          <div className="card" style={{ padding: '12px 14px' }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase' }}>
              Current Value
            </span>
            <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
              {currencySymbol}{metrics.currentHoldingValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {metrics.holdingQty > 0 ? `@ CMP ${currencySymbol}${stock.currentPrice.toFixed(2)}` : 'Position Exited'}
            </div>
          </div>

          {/* Unrealized P&L */}
          <div className="card" style={{
            padding: '12px 14px',
            borderColor: metrics.holdingQty > 0 ? (metrics.unrealizedPnl >= 0 ? 'var(--profit-border)' : 'var(--loss-border)') : undefined
          }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase' }}>
              Unrealized P&L
            </span>
            <div style={{
              fontSize: '18px',
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              marginTop: '4px',
              color: metrics.unrealizedPnl >= 0 ? 'var(--profit)' : 'var(--loss)'
            }}>
              {metrics.unrealizedPnl >= 0 ? '+' : ''}{currencySymbol}{metrics.unrealizedPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div style={{
              fontSize: '11px',
              fontWeight: 700,
              marginTop: '2px',
              color: metrics.unrealizedPnl >= 0 ? 'var(--profit)' : 'var(--loss)'
            }}>
              {metrics.unrealizedPnlPercent >= 0 ? '+' : ''}{metrics.unrealizedPnlPercent.toFixed(1)}%
            </div>
          </div>

          {/* Realized P&L */}
          <div className="card" style={{
            padding: '12px 14px',
            borderColor: metrics.totalSoldQty > 0 ? (metrics.realizedPnl >= 0 ? 'var(--profit-border)' : 'var(--loss-border)') : undefined
          }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase' }}>
              Realized P&L
            </span>
            <div style={{
              fontSize: '18px',
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              marginTop: '4px',
              color: metrics.realizedPnl >= 0 ? 'var(--profit)' : 'var(--loss)'
            }}>
              {metrics.realizedPnl >= 0 ? '+' : ''}{currencySymbol}{metrics.realizedPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div style={{
              fontSize: '11px',
              fontWeight: 700,
              marginTop: '2px',
              color: metrics.realizedPnl >= 0 ? 'var(--profit)' : 'var(--loss)'
            }}>
              {metrics.realizedPnlPercent >= 0 ? '+' : ''}{metrics.realizedPnlPercent.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Investment Notes / Thesis (if any) */}
        {stock.notes && (
          <div style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 16px'
          }}>
            <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
              Investment Notes & Strategy
            </span>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
              {stock.notes}
            </p>
          </div>
        )}

        {/* Transactions Ledger Table */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
              Transaction History & Lots ({sortedTransactions.length})
            </h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => onOpenAddTransaction(stock, 'BUY')}
                className="btn btn-ghost"
                style={{ fontSize: '11px', padding: '4px 8px', color: 'var(--profit)', border: '1px solid var(--profit-border)' }}
              >
                + Add Buy
              </button>
              {metrics.holdingQty > 0 && (
                <button
                  onClick={() => onOpenAddTransaction(stock, 'SELL')}
                  className="btn btn-ghost"
                  style={{ fontSize: '11px', padding: '4px 8px', color: 'var(--loss)', border: '1px solid var(--loss-border)' }}
                >
                  - Add Sell
                </button>
              )}
            </div>
          </div>

          {sortedTransactions.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '24px',
              background: 'var(--bg-card)',
              border: '1px dashed var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--text-secondary)',
              fontSize: '13px'
            }}>
              No transactions recorded yet. Click "+ Add Buy" to log your first purchase lot.
            </div>
          ) : (
            <div className="table-container" style={{ maxHeight: '280px', overflowY: 'auto' }}>
              <table className="table" style={{ width: '100%', fontSize: '12px' }}>
                <thead>
                  <tr>
                    <th style={{ width: '110px' }}>Date</th>
                    <th style={{ width: '80px' }}>Type</th>
                    <th style={{ textAlign: 'right' }}>Quantity</th>
                    <th style={{ textAlign: 'right' }}>Price</th>
                    <th style={{ textAlign: 'right' }}>Total Outlay</th>
                    <th>Notes</th>
                    <th style={{ width: '40px', textAlign: 'center' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {sortedTransactions.map((tx) => {
                    const isBuy = tx.type === 'BUY';
                    const totalVal = (Number(tx.quantity) * Number(tx.price)) + (isBuy ? (Number(tx.fees) || 0) : -(Number(tx.fees) || 0));

                    return (
                      <tr key={tx.id}>
                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {tx.date}
                        </td>
                        <td>
                          <span style={{
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontSize: '10px',
                            fontWeight: 800,
                            background: isBuy ? 'var(--profit-subtle)' : 'var(--loss-subtle)',
                            color: isBuy ? 'var(--profit)' : 'var(--loss)',
                            border: `1px solid ${isBuy ? 'var(--profit-border)' : 'var(--loss-border)'}`
                          }}>
                            {isBuy ? 'BUY (+)' : 'SELL (-)'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {tx.quantity}
                        </td>
                        <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                          {currencySymbol}{Number(tx.price).toFixed(2)}
                        </td>
                        <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: isBuy ? 'var(--text-primary)' : 'var(--profit)' }}>
                          {currencySymbol}{totalVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '11px', maxWidth: '160px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                          {tx.notes || '-'}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            onClick={() => handleDeleteTx(tx.id, tx)}
                            className="btn btn-ghost"
                            style={{ padding: '3px', color: 'var(--text-muted)', hoverColor: 'var(--loss)' } as any}
                            title="Delete Transaction"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </Modal>
  );
};
