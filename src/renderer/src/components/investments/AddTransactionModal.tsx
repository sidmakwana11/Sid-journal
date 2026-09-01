import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { StockInvestment, TransactionType } from '../../types/investment';
import { addTransactionToStock, calculateStockMetrics } from '../../utils/investmentStorage';
import { PlusCircle, MinusCircle, DollarSign, Calendar, AlertCircle } from 'lucide-react';

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  stock: StockInvestment | null;
  initialType?: TransactionType;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  stock,
  initialType = 'BUY'
}) => {
  const [type, setType] = useState<TransactionType>(initialType);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [quantity, setQuantity] = useState<string>('');
  const [price, setPrice] = useState<string>('');
  const [fees, setFees] = useState<string>('0');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    setType(initialType);
    setDate(new Date().toISOString().split('T')[0]);
    setQuantity('');
    if (stock) {
      setPrice(stock.currentPrice ? stock.currentPrice.toString() : '');
    } else {
      setPrice('');
    }
    setFees('0');
    setNotes(initialType === 'BUY' ? 'Added quantity' : 'Booked profit/exit');
    setErrors({});
  }, [stock, initialType, isOpen]);

  if (!stock) return null;

  const metrics = calculateStockMetrics(stock);
  const availableHolding = metrics.holdingQty;
  const currencySymbol = stock.currency === 'INR' ? '₹' : stock.currency === 'EUR' ? '€' : stock.currency === 'GBP' ? '£' : '$';

  const validate = () => {
    const errs: { [key: string]: string } = {};
    const q = parseFloat(quantity);
    if (isNaN(q) || q <= 0) {
      errs.quantity = 'Quantity must be greater than 0';
    } else if (type === 'SELL' && q > availableHolding + 0.00001) {
      errs.quantity = `Cannot sell more than holding quantity (${availableHolding} shares)`;
    }

    const p = parseFloat(price);
    if (isNaN(p) || p <= 0) {
      errs.price = 'Price per share must be greater than 0';
    }

    if (!date) {
      errs.date = 'Date is required';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    addTransactionToStock(stock.id, {
      type,
      date,
      quantity: parseFloat(quantity),
      price: parseFloat(price),
      fees: parseFloat(fees) || 0,
      notes
    });

    onSaved();
    onClose();
  };

  const handleQuickPercent = (pct: number) => {
    if (availableHolding <= 0) return;
    const qty = (availableHolding * pct) / 100;
    setQuantity(qty.toString());
  };

  const parsedQty = parseFloat(quantity) || 0;
  const parsedPrice = parseFloat(price) || 0;
  const parsedFees = parseFloat(fees) || 0;

  // Real-time Preview calculations
  let previewEstPnl = 0;
  let previewEstPnlPercent = 0;
  let previewNewHoldingQty = availableHolding;
  let previewNewAvgBuyPrice = metrics.avgBuyPrice;

  if (type === 'SELL' && parsedQty > 0 && parsedPrice > 0) {
    const sellRevenue = (parsedQty * parsedPrice) - parsedFees;
    const costBasis = parsedQty * metrics.avgBuyPrice;
    previewEstPnl = sellRevenue - costBasis;
    previewEstPnlPercent = costBasis > 0 ? (previewEstPnl / costBasis) * 100 : 0;
    previewNewHoldingQty = Math.max(0, availableHolding - parsedQty);
  } else if (type === 'BUY' && parsedQty > 0 && parsedPrice > 0) {
    const newTotalQty = metrics.totalBoughtQty + parsedQty;
    const newTotalCost = metrics.totalInvestedAmount + (parsedQty * parsedPrice) + parsedFees;
    previewNewAvgBuyPrice = newTotalQty > 0 ? (newTotalCost / newTotalQty) : parsedPrice;
    previewNewHoldingQty = availableHolding + parsedQty;
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {type === 'BUY' ? (
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              background: 'var(--profit-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--profit)'
            }}>
              <PlusCircle size={16} />
            </div>
          ) : (
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              background: 'var(--warning-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--warning)'
            }}>
              <MinusCircle size={16} />
            </div>
          )}
          <span>
            {type === 'BUY' ? 'Add Quantity (Buy More)' : 'Sell Shares (Record Exit)'} — {stock.symbol}
          </span>
        </div>
      }
      maxWidth="580px"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', width: '100%' }}>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button
            type="submit"
            form="transaction-form"
            className={type === 'BUY' ? 'btn btn-primary' : 'btn btn-danger'}
            style={type === 'SELL' ? { background: 'var(--loss)', borderColor: 'var(--loss)' } : {}}
          >
            {type === 'BUY' ? '+ Add Buy Transaction' : '- Record Sell Execution'}
          </button>
        </div>
      }
    >
      <form id="transaction-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        
        {/* Type Switcher Tabs */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          background: 'var(--bg-input)',
          padding: '4px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)'
        }}>
          <button
            type="button"
            onClick={() => setType('BUY')}
            style={{
              padding: '8px 12px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '13px',
              background: type === 'BUY' ? 'var(--profit-subtle)' : 'transparent',
              color: type === 'BUY' ? 'var(--profit)' : 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              transition: 'all 0.15s ease'
            }}
          >
            <PlusCircle size={15} />
            <span>Add Quantity (BUY)</span>
          </button>

          <button
            type="button"
            onClick={() => setType('SELL')}
            disabled={availableHolding <= 0}
            style={{
              padding: '8px 12px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              cursor: availableHolding <= 0 ? 'not-allowed' : 'pointer',
              fontWeight: 700,
              fontSize: '13px',
              opacity: availableHolding <= 0 ? 0.4 : 1,
              background: type === 'SELL' ? 'var(--loss-subtle)' : 'transparent',
              color: type === 'SELL' ? 'var(--loss)' : 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              transition: 'all 0.15s ease'
            }}
          >
            <MinusCircle size={15} />
            <span>Sell Shares (SELL)</span>
          </button>
        </div>

        {/* Current Position Context Banner */}
        <div style={{
          background: 'var(--bg-card-alt)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '12px'
        }}>
          <div>
            <span style={{ color: 'var(--text-secondary)' }}>Current Holding: </span>
            <span style={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
              {availableHolding} shares
            </span>
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)' }}>Avg Buy Price: </span>
            <span style={{ fontWeight: 800, color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>
              {currencySymbol}{metrics.avgBuyPrice.toFixed(2)}
            </span>
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)' }}>CMP: </span>
            <span style={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
              {currencySymbol}{stock.currentPrice.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Form Inputs Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '12px' }}>
          <div className="form-group">
            <label className="form-label">
              {type === 'BUY' ? 'Buy Date *' : 'Sell Date *'}
            </label>
            <input
              type="date"
              className="input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            {errors.date && <span style={{ color: 'var(--loss)', fontSize: '11px', marginTop: '3px' }}>{errors.date}</span>}
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label">
                Quantity *
              </label>
            </div>
            <input
              type="number"
              step="any"
              className="input"
              placeholder="e.g. 25"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              autoFocus
            />
            {errors.quantity && <span style={{ color: 'var(--loss)', fontSize: '11px', marginTop: '3px' }}>{errors.quantity}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">
              {type === 'BUY' ? 'Buy Price / Share *' : 'Sell Price / Share *'}
            </label>
            <input
              type="number"
              step="any"
              className="input"
              placeholder="e.g. 175.50"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
            {errors.price && <span style={{ color: 'var(--loss)', fontSize: '11px', marginTop: '3px' }}>{errors.price}</span>}
          </div>
        </div>

        {/* Quick Sell Percentage Helpers (Only in SELL mode) */}
        {type === 'SELL' && availableHolding > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600 }}>Quick Select:</span>
            {[25, 50, 75, 100].map(pct => (
              <button
                key={pct}
                type="button"
                onClick={() => handleQuickPercent(pct)}
                className="btn btn-ghost"
                style={{
                  fontSize: '11px',
                  padding: '3px 8px',
                  borderRadius: 'var(--radius-xs)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)'
                }}
              >
                {pct === 100 ? 'All (100%)' : `${pct}%`}
              </button>
            ))}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
          <div className="form-group">
            <label className="form-label">
              Brokerage / Fees ({currencySymbol})
            </label>
            <input
              type="number"
              step="any"
              className="input"
              placeholder="0.00"
              value={fees}
              onChange={(e) => setFees(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              Transaction Notes
            </label>
            <input
              type="text"
              className="input"
              placeholder={type === 'BUY' ? 'e.g. Averaged down on dip' : 'e.g. Took partial profit at resistance'}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        {/* Live Calculation Preview Card */}
        {parsedQty > 0 && parsedPrice > 0 && (
          <div style={{
            background: type === 'BUY' ? 'var(--profit-subtle)' : previewEstPnl >= 0 ? 'var(--profit-subtle)' : 'var(--loss-subtle)',
            border: `1px solid ${type === 'BUY' ? 'var(--profit-border)' : previewEstPnl >= 0 ? 'var(--profit-border)' : 'var(--loss-border)'}`,
            borderRadius: 'var(--radius-md)',
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            fontSize: '12px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>
                {type === 'BUY' ? 'Total Buy Outlay:' : 'Gross Sell Value:'}
              </span>
              <span style={{ fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                {currencySymbol}{((parsedQty * parsedPrice) + (type === 'BUY' ? parsedFees : -parsedFees)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            {type === 'BUY' ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px', borderTop: '1px dashed var(--profit-border)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>New Weighted Avg Buy Price:</span>
                <span style={{ fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--profit)' }}>
                  {currencySymbol}{previewNewAvgBuyPrice.toFixed(2)} / share
                </span>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px', borderTop: '1px dashed var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Realized Profit / Loss for this sell:</span>
                <span style={{
                  fontWeight: 800,
                  fontFamily: 'var(--font-mono)',
                  color: previewEstPnl >= 0 ? 'var(--profit)' : 'var(--loss)'
                }}>
                  {previewEstPnl >= 0 ? '+' : ''}{currencySymbol}{previewEstPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({previewEstPnlPercent >= 0 ? '+' : ''}{previewEstPnlPercent.toFixed(1)}%)
                </span>
              </div>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
};
