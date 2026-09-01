import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { StockInvestment } from '../../types/investment';
import { createStockInvestment, updateStockInvestment } from '../../utils/investmentStorage';
import { TrendingUp, DollarSign, Calendar, Tag, FileText, Target, ShieldAlert } from 'lucide-react';

interface InvestmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  stockToEdit?: StockInvestment | null;
}

const CATEGORY_OPTIONS = [
  'Technology',
  'Financials',
  'Healthcare',
  'Consumer Discretionary',
  'Consumer Staples',
  'Energy & Oil',
  'Industrials',
  'Real Estate / REIT',
  'Index ETF / Mutual Fund',
  'Semiconductors',
  'Electric Vehicles / Auto',
  'Crypto / Digital Asset',
  'Other'
];

const CURRENCY_OPTIONS = [
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'INR', symbol: '₹', label: 'INR (₹)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' }
];

export const InvestmentModal: React.FC<InvestmentModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  stockToEdit
}) => {
  const isEditing = Boolean(stockToEdit);

  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Technology');
  const [currency, setCurrency] = useState('USD');
  const [currentPrice, setCurrentPrice] = useState<string>('');
  const [targetPrice, setTargetPrice] = useState<string>('');
  const [stopLoss, setStopLoss] = useState<string>('');
  const [notes, setNotes] = useState('');

  // Initial Buy fields (only when creating new)
  const [buyDate, setBuyDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [buyQuantity, setBuyQuantity] = useState<string>('10');
  const [buyPrice, setBuyPrice] = useState<string>('');
  const [buyFees, setBuyFees] = useState<string>('0');
  const [buyNotes, setBuyNotes] = useState('');

  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    if (stockToEdit) {
      setSymbol(stockToEdit.symbol || '');
      setName(stockToEdit.name || '');
      setCategory(stockToEdit.category || 'Technology');
      setCurrency(stockToEdit.currency || 'USD');
      setCurrentPrice(stockToEdit.currentPrice?.toString() || '');
      setTargetPrice(stockToEdit.targetPrice?.toString() || '');
      setStopLoss(stockToEdit.stopLoss?.toString() || '');
      setNotes(stockToEdit.notes || '');
    } else {
      // Reset for new creation
      setSymbol('');
      setName('');
      setCategory('Technology');
      setCurrency('USD');
      setCurrentPrice('');
      setTargetPrice('');
      setStopLoss('');
      setNotes('');
      setBuyDate(new Date().toISOString().split('T')[0]);
      setBuyQuantity('10');
      setBuyPrice('');
      setBuyFees('0');
      setBuyNotes('Initial buy');
    }
    setErrors({});
  }, [stockToEdit, isOpen]);

  const validate = () => {
    const errs: { [key: string]: string } = {};
    if (!symbol.trim()) {
      errs.symbol = 'Stock symbol/ticker is required';
    }
    if (!isEditing) {
      const q = parseFloat(buyQuantity);
      if (isNaN(q) || q <= 0) {
        errs.buyQuantity = 'Initial quantity must be greater than 0';
      }
      const p = parseFloat(buyPrice);
      if (isNaN(p) || p <= 0) {
        errs.buyPrice = 'Buy price per share must be greater than 0';
      }
    } else {
      const cmp = parseFloat(currentPrice);
      if (isNaN(cmp) || cmp < 0) {
        errs.currentPrice = 'Current market price is invalid';
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (isEditing && stockToEdit) {
      updateStockInvestment(stockToEdit.id, {
        symbol: symbol.trim().toUpperCase(),
        name: name.trim() || symbol.trim().toUpperCase(),
        category,
        currency,
        currentPrice: parseFloat(currentPrice) || stockToEdit.currentPrice,
        targetPrice: targetPrice ? parseFloat(targetPrice) : undefined,
        stopLoss: stopLoss ? parseFloat(stopLoss) : undefined,
        notes
      });
    } else {
      const bPrice = parseFloat(buyPrice);
      const cPrice = currentPrice ? parseFloat(currentPrice) : bPrice;

      createStockInvestment({
        symbol: symbol.trim().toUpperCase(),
        name: name.trim() || symbol.trim().toUpperCase(),
        category,
        currency,
        currentPrice: cPrice,
        targetPrice: targetPrice ? parseFloat(targetPrice) : undefined,
        stopLoss: stopLoss ? parseFloat(stopLoss) : undefined,
        notes,
        initialBuy: {
          date: buyDate,
          quantity: parseFloat(buyQuantity),
          price: bPrice,
          fees: parseFloat(buyFees) || 0,
          notes: buyNotes || 'Initial purchase'
        }
      });
    }

    onSaved();
    onClose();
  };

  const selectedCurrencySymbol = CURRENCY_OPTIONS.find(c => c.code === currency)?.symbol || '$';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            width: '28px',
            height: '28px',
            borderRadius: '6px',
            background: 'var(--accent-primary-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-primary)'
          }}>
            <TrendingUp size={16} />
          </div>
          <span>{isEditing ? `Edit Stock Details: ${stockToEdit?.symbol}` : 'Add New Stock Investment'}</span>
        </div>
      }
      maxWidth="680px"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', width: '100%' }}>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" form="stock-investment-form" className="btn btn-primary">
            {isEditing ? 'Save Changes' : 'Add Investment'}
          </button>
        </div>
      }
    >
      <form id="stock-investment-form" onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        
        {/* Stock Identification */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
          <div className="form-group">
            <label className="form-label" style={{ fontWeight: 700 }}>
              Symbol / Ticker *
            </label>
            <input
              type="text"
              className="input"
              placeholder="e.g. AAPL, NVDA, TCS"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              autoFocus
              style={{ fontWeight: 700, letterSpacing: '0.05em' }}
            />
            {errors.symbol && <span style={{ color: 'var(--loss)', fontSize: '11px', marginTop: '3px' }}>{errors.symbol}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">
              Company / Stock Name
            </label>
            <input
              type="text"
              className="input"
              placeholder="e.g. Apple Inc., Nvidia Corp"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </div>

        {/* Sector & Currency */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="form-group">
            <label className="form-label">
              Category / Sector
            </label>
            <select
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORY_OPTIONS.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              Currency
            </label>
            <select
              className="input"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {CURRENCY_OPTIONS.map(cur => (
                <option key={cur.code} value={cur.code}>{cur.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Price Tracking */}
        <div style={{
          background: 'var(--bg-card-alt)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Current Market Price & Targets
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">
                CMP ({selectedCurrencySymbol}) {isEditing ? '*' : '(Optional)'}
              </label>
              <input
                type="number"
                step="any"
                className="input"
                placeholder={isEditing ? '0.00' : 'Defaults to Buy Price'}
                value={currentPrice}
                onChange={(e) => setCurrentPrice(e.target.value)}
              />
              {errors.currentPrice && <span style={{ color: 'var(--loss)', fontSize: '11px', marginTop: '3px' }}>{errors.currentPrice}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Target Price ({selectedCurrencySymbol})
              </label>
              <input
                type="number"
                step="any"
                className="input"
                placeholder="Optional"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Stop Loss ({selectedCurrencySymbol})
              </label>
              <input
                type="number"
                step="any"
                className="input"
                placeholder="Optional"
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Initial Buy details (shown when creating new stock) */}
        {!isEditing && (
          <div style={{
            background: 'var(--profit-subtle)',
            border: '1px solid var(--profit-border)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--profit)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Initial Purchase Details
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                You can add more buys or sells later anytime
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr', gap: '10px' }}>
              <div className="form-group">
                <label className="form-label">
                  Buy Date *
                </label>
                <input
                  type="date"
                  className="input"
                  value={buyDate}
                  onChange={(e) => setBuyDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Quantity (Shares) *
                </label>
                <input
                  type="number"
                  step="any"
                  className="input"
                  placeholder="e.g. 50"
                  value={buyQuantity}
                  onChange={(e) => setBuyQuantity(e.target.value)}
                />
                {errors.buyQuantity && <span style={{ color: 'var(--loss)', fontSize: '11px', marginTop: '3px' }}>{errors.buyQuantity}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">
                  Buy Price / Share *
                </label>
                <input
                  type="number"
                  step="any"
                  className="input"
                  placeholder="e.g. 150.00"
                  value={buyPrice}
                  onChange={(e) => setBuyPrice(e.target.value)}
                />
                {errors.buyPrice && <span style={{ color: 'var(--loss)', fontSize: '11px', marginTop: '3px' }}>{errors.buyPrice}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">
                  Fees / Tax
                </label>
                <input
                  type="number"
                  step="any"
                  className="input"
                  placeholder="0.00"
                  value={buyFees}
                  onChange={(e) => setBuyFees(e.target.value)}
                />
              </div>
            </div>

            {/* Estimated Total Invested preview */}
            {parseFloat(buyQuantity) > 0 && parseFloat(buyPrice) > 0 && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '12px',
                paddingTop: '6px',
                borderTop: '1px dashed var(--profit-border)'
              }}>
                <span style={{ color: 'var(--text-secondary)' }}>Initial Investment Capital:</span>
                <span style={{ fontWeight: 800, color: 'var(--profit)', fontFamily: 'var(--font-mono)' }}>
                  {selectedCurrencySymbol}{((parseFloat(buyQuantity) * parseFloat(buyPrice)) + (parseFloat(buyFees) || 0)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Investment Notes / Thesis */}
        <div className="form-group">
          <label className="form-label">
            Notes / Investment Thesis
          </label>
          <textarea
            className="input"
            rows={3}
            placeholder="Key catalyst, valuation, holding timeframe, dividend info, etc."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
};
