import React, { useState, useEffect, useRef } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  Image as ImageIcon, 
  Trash2, 
  RefreshCw, 
  Eye, 
  Shield, 
  Layers, 
  Sparkles, 
  Smile, 
  AlertTriangle, 
  Wallet, 
  Target, 
  TrendingUp, 
  Activity, 
  ArrowUpRight, 
  ArrowDownRight,
  RotateCcw,
  Clock,
  Edit3
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { ScreenshotViewerModal, ScreenshotItem } from './ScreenshotViewerModal';
import { Trade, Strategy, StrategyRule, Tag, Mistake, TradeRuleResult, PersonalAccount, FundedAccount, FundedPhase } from '../../types';
import { formatCurrency, formatDateTime, formatPercent, formatRMultiple } from '../../utils/formatters';
import { isPropFailed } from '../../utils/propStatus';
import { useAccount } from '../../context/AccountContext';

const toDateTimeLocal = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
};

const fromDateTimeLocal = (localStr: string): string => {
  if (!localStr) return new Date().toISOString();
  try {
    const d = new Date(localStr);
    if (isNaN(d.getTime())) return new Date().toISOString();
    return d.toISOString();
  } catch {
    return new Date().toISOString();
  }
};

interface TradeReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  tradeId: string | null;
  onTradeSaved: () => void;
  onNavigateTrade?: (tradeId: string) => void;
}

export const TradeReviewModal: React.FC<TradeReviewModalProps> = ({
  isOpen,
  onClose,
  tradeId,
  onTradeSaved,
  onNavigateTrade
}) => {
  const { personalAccounts, fundedAccounts, triggerGlobalRefresh } = useAccount();

  const [trade, setTrade] = useState<Trade | null>(null);
  const [prevId, setPrevId] = useState<string | null>(null);
  const [nextId, setNextId] = useState<string | null>(null);
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [allMistakes, setAllMistakes] = useState<Mistake[]>([]);
  const [screenshots, setScreenshots] = useState<ScreenshotItem[]>([]);
  const [uploadingTag, setUploadingTag] = useState<string>('entry');
  const [isViewingScreenshot, setIsViewingScreenshot] = useState(false);
  const [viewerInitialTag, setViewerInitialTag] = useState<string>('entry');
  const [editingCaptionId, setEditingCaptionId] = useState<string | null>(null);
  const [tempCaption, setTempCaption] = useState<string>('');

  // Account Association State
  const [assignedTargetType, setAssignedTargetType] = useState<'personal' | 'phase' | 'none'>('none');
  const [assignedTargetId, setAssignedTargetId] = useState<string>('');

  // Editable Execution Audit Record State
  const [symbol, setSymbol] = useState<string>('');
  const [direction, setDirection] = useState<'BUY' | 'SELL'>('BUY');
  const [volume, setVolume] = useState<string>('');
  const [entryPrice, setEntryPrice] = useState<string>('');
  const [exitPrice, setExitPrice] = useState<string>('');
  const [stopLoss, setStopLoss] = useState<string>('');
  const [takeProfit, setTakeProfit] = useState<string>('');
  const [grossProfit, setGrossProfit] = useState<string>('');
  const [commission, setCommission] = useState<string>('');
  const [swap, setSwap] = useState<string>('');
  const [netPnl, setNetPnl] = useState<string>('');
  const [openTime, setOpenTime] = useState<string>('');
  const [closeTime, setCloseTime] = useState<string>('');

  // Journal form state
  const [selectedStrategyId, setSelectedStrategyId] = useState<string>('');
  const [activeRules, setActiveRules] = useState<{ ruleId?: string; ruleText: string; ruleOrder: number; followed: boolean }[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedMistakes, setSelectedMistakes] = useState<string[]>([]);
  const [emotionBefore, setEmotionBefore] = useState<string>('');
  const [emotionDuring, setEmotionDuring] = useState<string>('');
  const [emotionAfter, setEmotionAfter] = useState<string>('');
  const [confidence, setConfidence] = useState<number>(7);
  const [discipline, setDiscipline] = useState<number>(8);
  const [setup, setSetup] = useState<string>('');
  const [entryReason, setEntryReason] = useState<string>('');
  const [exitReason, setExitReason] = useState<string>('');
  const [marketCondition, setMarketCondition] = useState<string>('');
  const [tradeQuality, setTradeQuality] = useState<number>(4);
  const [whatWentWell, setWhatWentWell] = useState<string>('');
  const [whatWentWrong, setWhatWentWrong] = useState<string>('');
  const [lessonLearned, setLessonLearned] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  
  // Risk & Overrides
  const [initialRiskAmount, setInitialRiskAmount] = useState<string>('');

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Keyboard navigation for fast sequential review
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'ArrowLeft' && prevId && onNavigateTrade) {
        onNavigateTrade(prevId);
      } else if (e.key === 'ArrowRight' && nextId && onNavigateTrade) {
        onNavigateTrade(nextId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, prevId, nextId, onNavigateTrade]);

  // Load trade details and reference data
  useEffect(() => {
    if (!isOpen || !tradeId || !window.tradingJournal) return;

    const loadData = async () => {
      try {
        const [loadedTrade, adjacent, strats, tags, mistakes, ssList] = await Promise.all([
          window.tradingJournal.trades.getById(tradeId),
          window.tradingJournal.trades.getAdjacent(tradeId),
          window.tradingJournal.strategies.getAll(),
          window.tradingJournal.tags.getAll(),
          window.tradingJournal.mistakes.getAll(),
          window.tradingJournal.screenshots.getAll 
            ? window.tradingJournal.screenshots.getAll(tradeId)
            : window.tradingJournal.screenshots.get(tradeId).then(s => s ? [s] : [])
        ]);

        if (!loadedTrade) return;

        setTrade(loadedTrade);
        setPrevId(adjacent.prevId);
        setNextId(adjacent.nextId);
        setStrategies(strats);
        setAllTags(tags);
        setAllMistakes(mistakes);
        setScreenshots(ssList || []);

        // Account association
        if (loadedTrade.account_id) {
          setAssignedTargetType('personal');
          setAssignedTargetId(loadedTrade.account_id);
        } else if (loadedTrade.funded_phase_id) {
          setAssignedTargetType('phase');
          setAssignedTargetId(loadedTrade.funded_phase_id);
        } else {
          setAssignedTargetType('none');
          setAssignedTargetId('');
        }

        // Populate audit execution fields
        setSymbol(loadedTrade.symbol || 'XAUUSD');
        setDirection(loadedTrade.direction || 'BUY');
        setVolume(loadedTrade.manual_volume !== undefined && loadedTrade.manual_volume !== null ? String(loadedTrade.manual_volume) : String(loadedTrade.volume ?? '0.1'));
        setEntryPrice(loadedTrade.manual_entry_price !== undefined && loadedTrade.manual_entry_price !== null ? String(loadedTrade.manual_entry_price) : String(loadedTrade.entry_price ?? ''));
        setExitPrice(loadedTrade.manual_exit_price !== undefined && loadedTrade.manual_exit_price !== null ? String(loadedTrade.manual_exit_price) : String(loadedTrade.exit_price ?? ''));
        setStopLoss(loadedTrade.manual_stop_loss !== undefined && loadedTrade.manual_stop_loss !== null ? String(loadedTrade.manual_stop_loss) : (loadedTrade.stop_loss !== undefined && loadedTrade.stop_loss !== null ? String(loadedTrade.stop_loss) : ''));
        setTakeProfit(loadedTrade.manual_take_profit !== undefined && loadedTrade.manual_take_profit !== null ? String(loadedTrade.manual_take_profit) : (loadedTrade.take_profit !== undefined && loadedTrade.take_profit !== null ? String(loadedTrade.take_profit) : ''));
        setGrossProfit(loadedTrade.gross_profit !== undefined && loadedTrade.gross_profit !== null ? String(loadedTrade.gross_profit) : '');
        setCommission(loadedTrade.commission !== undefined && loadedTrade.commission !== null ? String(loadedTrade.commission) : '0');
        setSwap(loadedTrade.swap !== undefined && loadedTrade.swap !== null ? String(loadedTrade.swap) : '0');
        setNetPnl(loadedTrade.net_pnl !== undefined && loadedTrade.net_pnl !== null ? String(loadedTrade.net_pnl) : '');
        setOpenTime(toDateTimeLocal(loadedTrade.open_time));
        setCloseTime(toDateTimeLocal(loadedTrade.close_time));

        // Populate fields from trade
        setSelectedStrategyId(loadedTrade.strategy_id || '');
        setSelectedTags((loadedTrade.tags || []).map((t: Tag) => t.name));
        setSelectedMistakes((loadedTrade.mistakes || []).map((m: Mistake) => m.name));
        setEmotionBefore(loadedTrade.emotion_before || 'Calm');
        setEmotionDuring(loadedTrade.emotion_during || 'Focused');
        setEmotionAfter(loadedTrade.emotion_after || (loadedTrade.net_pnl >= 0 ? 'Satisfied' : 'Neutral'));
        setConfidence(loadedTrade.confidence ?? 7);
        setDiscipline(loadedTrade.discipline ?? 8);
        setSetup(loadedTrade.setup || '');
        setEntryReason(loadedTrade.entry_reason || '');
        setExitReason(loadedTrade.exit_reason || '');
        setMarketCondition(loadedTrade.market_condition || 'Trending');
        setTradeQuality(loadedTrade.trade_quality || (loadedTrade.net_pnl >= 0 ? 4 : 3));
        setWhatWentWell(loadedTrade.what_went_well || '');
        setWhatWentWrong(loadedTrade.what_went_wrong || '');
        setLessonLearned(loadedTrade.lesson_learned || '');
        setNotes(loadedTrade.notes || '');

        setInitialRiskAmount(loadedTrade.initial_risk_amount ? String(loadedTrade.initial_risk_amount) : '');

        // Populate dynamic rules / historical snapshot
        if (loadedTrade.rule_results && loadedTrade.rule_results.length > 0) {
          setActiveRules(
            loadedTrade.rule_results.map((r: TradeRuleResult) => ({
              ruleId: r.strategy_rule_id,
              ruleText: r.rule_text_snapshot,
              ruleOrder: r.rule_order_snapshot,
              followed: r.followed === 1
            }))
          );
        } else if (loadedTrade.strategy_id) {
          const matchedStrat = strats.find(s => s.id === loadedTrade.strategy_id);
          if (matchedStrat && matchedStrat.rules) {
            setActiveRules(
              matchedStrat.rules.map((r: StrategyRule) => ({
                ruleId: r.id,
                ruleText: r.rule_text,
                ruleOrder: r.rule_order,
                followed: false
              }))
            );
          }
        } else {
          setActiveRules([]);
        }
      } catch (err) {
        console.error('Error loading trade details:', err);
      }
    };

    loadData();
  }, [isOpen, tradeId]);

  // Auto-calculate Net PnL = Gross + Comm + Swap
  const handleAutoCalcNetPnl = () => {
    const gross = parseFloat(grossProfit) || 0;
    const comm = parseFloat(commission) || 0;
    const swp = parseFloat(swap) || 0;
    const calculated = (gross + comm + swp).toFixed(2);
    setNetPnl(calculated);
  };

  // Reset audit fields to original loaded trade values
  const handleResetAudit = () => {
    if (!trade) return;
    setSymbol(trade.symbol);
    setDirection(trade.direction);
    setVolume(String(trade.volume));
    setEntryPrice(String(trade.entry_price));
    setExitPrice(String(trade.exit_price));
    setStopLoss(trade.stop_loss !== undefined && trade.stop_loss !== null ? String(trade.stop_loss) : '');
    setTakeProfit(trade.take_profit !== undefined && trade.take_profit !== null ? String(trade.take_profit) : '');
    setGrossProfit(String(trade.gross_profit));
    setCommission(String(trade.commission));
    setSwap(String(trade.swap));
    setNetPnl(String(trade.net_pnl));
    setOpenTime(toDateTimeLocal(trade.open_time));
    setCloseTime(toDateTimeLocal(trade.close_time));
  };

  // When strategy changes dynamically
  const handleStrategyChange = (newStrategyId: string) => {
    setSelectedStrategyId(newStrategyId);
    if (!newStrategyId) {
      setActiveRules([]);
      return;
    }
    const matched = strategies.find(s => s.id === newStrategyId);
    if (matched && matched.rules) {
      setActiveRules(
        matched.rules.map((r: StrategyRule) => ({
          ruleId: r.id,
          ruleText: r.rule_text,
          ruleOrder: r.rule_order,
          followed: false
        }))
      );
    }
  };

  const handleToggleRule = (index: number) => {
    setActiveRules(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], followed: !copy[index].followed };
      return copy;
    });
  };

  // Paste listener for fast chart capture (Ctrl+V)
  useEffect(() => {
    if (!isOpen || !tradeId) return;

    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob && window.tradingJournal) {
            const reader = new FileReader();
            reader.onload = async () => {
              const base64Data = (reader.result as string).split(',')[1];
              await window.tradingJournal.screenshots.save(
                tradeId,
                base64Data,
                `pasted_${uploadingTag}_${Date.now()}.png`,
                'image/png',
                uploadingTag
              );
              const updatedList = await (window.tradingJournal.screenshots.getAll 
                ? window.tradingJournal.screenshots.getAll(tradeId)
                : window.tradingJournal.screenshots.get(tradeId).then(s => s ? [s] : []));
              setScreenshots(updatedList || []);
            };
            reader.readAsDataURL(blob);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen, tradeId, uploadingTag]);

  const handleUploadForTag = (tag: string) => {
    setUploadingTag(tag);
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !tradeId || !window.tradingJournal) return;

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = (reader.result as string).split(',')[1];
        await window.tradingJournal.screenshots.save(
          tradeId,
          base64Data,
          file.name,
          file.type || 'image/png',
          uploadingTag
        );
        const updatedList = await (window.tradingJournal.screenshots.getAll 
          ? window.tradingJournal.screenshots.getAll(tradeId)
          : window.tradingJournal.screenshots.get(tradeId).then(s => s ? [s] : []));
        setScreenshots(updatedList || []);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      alert(`Screenshot upload failed: ${err.message}`);
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  const handleDeleteScreenshot = async (screenshotId?: string, tag?: string) => {
    if (!tradeId || !window.tradingJournal) return;
    if (confirm('Delete this chart screenshot?')) {
      if (screenshotId && window.tradingJournal.screenshots.deleteById) {
        await window.tradingJournal.screenshots.deleteById(screenshotId);
      } else {
        await window.tradingJournal.screenshots.delete(tradeId);
      }
      const updatedList = await (window.tradingJournal.screenshots.getAll 
        ? window.tradingJournal.screenshots.getAll(tradeId)
        : window.tradingJournal.screenshots.get(tradeId).then(s => s ? [s] : []));
      setScreenshots(updatedList || []);
      if (updatedList?.length === 0) {
        setIsViewingScreenshot(false);
      }
    }
  };

  const handleSaveCaption = async (screenshotId: string) => {
    if (!screenshotId || !window.tradingJournal?.screenshots?.update) return;
    await window.tradingJournal.screenshots.update(screenshotId, { caption: tempCaption });
    setScreenshots(prev => prev.map(s => s.id === screenshotId ? { ...s, caption: tempCaption } : s));
    setEditingCaptionId(null);
  };

  const handleSaveReview = async () => {
    if (!tradeId || !window.tradingJournal || !trade) return;
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      const riskNum = initialRiskAmount !== '' ? parseFloat(initialRiskAmount) : undefined;
      const volNum = volume !== '' ? parseFloat(volume) : undefined;
      const entryNum = entryPrice !== '' ? parseFloat(entryPrice) : undefined;
      const exitNum = exitPrice !== '' ? parseFloat(exitPrice) : undefined;
      const slNum = stopLoss !== '' ? parseFloat(stopLoss) : null;
      const tpNum = takeProfit !== '' ? parseFloat(takeProfit) : null;
      const grossNum = grossProfit !== '' ? parseFloat(grossProfit) : undefined;
      const commNum = commission !== '' ? parseFloat(commission) : 0;
      const swapNum = swap !== '' ? parseFloat(swap) : 0;
      const pnlNum = netPnl !== '' ? parseFloat(netPnl) : (grossNum !== undefined ? Number((grossNum + commNum + swapNum).toFixed(2)) : undefined);
      const openIso = openTime ? fromDateTimeLocal(openTime) : undefined;
      const closeIso = closeTime ? fromDateTimeLocal(closeTime) : undefined;

      const ruleChecklist = activeRules.map(r => ({
        strategyRuleId: r.ruleId,
        ruleText: r.ruleText,
        ruleOrder: r.ruleOrder,
        followed: r.followed
      }));

      await window.tradingJournal.trades.updateJournal(
        tradeId,
        {
          account_id: assignedTargetType === 'personal' ? assignedTargetId : undefined,
          funded_phase_id: assignedTargetType === 'phase' ? assignedTargetId : undefined,
          strategy_id: selectedStrategyId || undefined,
          symbol: symbol.trim().toUpperCase() || trade.symbol,
          direction: direction || trade.direction,
          volume: volNum !== undefined ? volNum : trade.volume,
          entry_price: entryNum !== undefined ? entryNum : trade.entry_price,
          exit_price: exitNum !== undefined ? exitNum : trade.exit_price,
          stop_loss: slNum !== null && !isNaN(slNum) ? slNum : undefined,
          take_profit: tpNum !== null && !isNaN(tpNum) ? tpNum : undefined,
          gross_profit: grossNum !== undefined ? grossNum : trade.gross_profit,
          commission: commNum,
          swap: swapNum,
          net_pnl: pnlNum !== undefined ? pnlNum : trade.net_pnl,
          open_time: openIso || trade.open_time,
          close_time: closeIso || trade.close_time,
          initial_risk_amount: riskNum !== undefined ? riskNum : undefined,
          manual_entry_price: entryNum,
          manual_exit_price: exitNum,
          manual_stop_loss: slNum !== null ? slNum : undefined,
          manual_take_profit: tpNum !== null ? tpNum : undefined,
          manual_volume: volNum,
          setup,
          entry_reason: entryReason,
          exit_reason: exitReason,
          market_condition: marketCondition,
          trade_quality: tradeQuality,
          emotion_before: emotionBefore,
          emotion_during: emotionDuring,
          emotion_after: emotionAfter,
          confidence,
          discipline,
          what_went_well: whatWentWell,
          what_went_wrong: whatWentWrong,
          lesson_learned: lessonLearned,
          notes
        },
        selectedTags,
        selectedMistakes,
        ruleChecklist
      );

      setSaveSuccess(true);
      triggerGlobalRefresh();
      onTradeSaved();
      setTimeout(() => {
        setSaveSuccess(false);
      }, 3000);
    } catch (err: any) {
      alert(`Failed to save review: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen || !trade) return null;

  const followedCount = activeRules.filter(r => r.followed).length;
  const totalRules = activeRules.length;
  const compliancePct = totalRules > 0 ? (followedCount / totalRules) * 100 : 0;

  // Real-time dynamic recalculations
  const effectiveNetPnlNum = netPnl !== '' && !isNaN(parseFloat(netPnl)) 
    ? parseFloat(netPnl) 
    : trade.net_pnl;

  const effectiveRiskNum = initialRiskAmount !== '' && !isNaN(parseFloat(initialRiskAmount))
    ? parseFloat(initialRiskAmount)
    : (trade.initial_risk_amount ?? 0);

  const dynamicRMultiple = effectiveRiskNum > 0
    ? Number((effectiveNetPnlNum / effectiveRiskNum).toFixed(2))
    : (trade.r_multiple ?? null);

  const isProfitable = effectiveNetPnlNum >= 0;

  // Find assigned personal account or funded phase object
  const matchedPersonal = assignedTargetType === 'personal' 
    ? personalAccounts.find(a => a.id === assignedTargetId) 
    : null;

  const allPhases = fundedAccounts.flatMap(fa => (fa.phases || []).map(p => ({ ...p, parentAccount: fa })));
  const matchedPhase = assignedTargetType === 'phase' 
    ? allPhases.find(p => p.id === assignedTargetId) 
    : null;

  const emotionsList = ['Calm', 'Confident', 'Nervous', 'FOMO', 'Revenge', 'Uncertain', 'Excited', 'Focused', 'Frustrated', 'Neutral'];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="1140px"
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '19px', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              {symbol || trade.symbol}
            </span>
            <span className={`badge ${direction === 'BUY' ? 'badge-profit' : 'badge-loss'}`}>
              {direction} {volume || trade.volume} Lots
            </span>
            <span style={{
              fontSize: '17px',
              fontWeight: 800,
              color: isProfitable ? 'var(--profit)' : 'var(--loss)',
              fontFamily: 'var(--font-mono)'
            }}>
              {formatCurrency(effectiveNetPnlNum)}
            </span>
            {dynamicRMultiple !== null && (
              <span className={`badge ${dynamicRMultiple >= 0 ? 'badge-profit' : 'badge-loss'}`}>
                {formatRMultiple(dynamicRMultiple)}
              </span>
            )}
            <span className={`badge ${trade.review_status === 'reviewed' ? 'badge-blue' : 'badge-amber'}`}>
              {trade.review_status.toUpperCase()}
            </span>
          </div>

          {/* Sequential Review Navigation */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              onClick={() => prevId && onNavigateTrade && onNavigateTrade(prevId)}
              disabled={!prevId}
              className="btn btn-secondary"
              style={{ fontSize: '11px', padding: '5px 10px', opacity: prevId ? 1 : 0.4 }}
              title="Previous Trade (Keyboard: ← Left Arrow)"
            >
              <ChevronLeft size={14} />
              <span>Prev (←)</span>
            </button>
            <button
              onClick={() => nextId && onNavigateTrade && onNavigateTrade(nextId)}
              disabled={!nextId}
              className="btn btn-secondary"
              style={{ fontSize: '11px', padding: '5px 10px', opacity: nextId ? 1 : 0.4 }}
              title="Next Trade (Keyboard: → Right Arrow)"
            >
              <span>Next (→)</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      }
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div>
            {saveSuccess && (
              <span style={{ color: 'var(--profit)', fontSize: '13px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 size={16} />
                Trade review saved successfully!
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={onClose} className="btn btn-secondary">
              Close
            </button>
            <button
              onClick={handleSaveReview}
              disabled={isSaving}
              className="btn btn-primary"
              style={{ padding: '8px 24px' }}
            >
              <CheckCircle2 size={16} />
              <span>{isSaving ? 'Saving...' : 'Save Trade Review'}</span>
            </button>
          </div>
        </div>
      }
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1.08fr 1.22fr', gap: '22px' }}>
        {/* Left Column: Account Association, Impact Analytics & Execution Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          
          {/* Account Association & Post-Trade Analytics Impact Card */}
          <div className="card" style={{ padding: '18px', background: 'linear-gradient(135deg, var(--bg-card) 0%, var(--bg-card-alt) 100%)', border: '1px solid var(--accent-primary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', letterSpacing: '0.06em' }}>
                <Wallet size={15} color="var(--accent-primary)" />
                <span>Account Association & Post-Trade Analytics</span>
              </div>
            </div>

            {/* Account Picker */}
            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label className="form-label" style={{ fontSize: '11px' }}>Assigned Trading Account / Phase</label>
              <select
                value={`${assignedTargetType}:${assignedTargetId}`}
                onChange={(e) => {
                  const [type, id] = e.target.value.split(':');
                  setAssignedTargetType(type as any);
                  setAssignedTargetId(id || '');
                }}
                className="select"
                style={{ fontSize: '12px', fontWeight: 700 }}
              >
                <option value="none:">-- No Account Assigned --</option>
                <optgroup label="Personal Accounts">
                  {personalAccounts.map(a => (
                    <option key={a.id} value={`personal:${a.id}`}>
                      {a.name} ({a.broker || 'Personal'} · {a.currency})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Funded Prop Evaluation Phases">
                  {fundedAccounts.flatMap(fa => (fa.phases || []).map((p: FundedPhase) => {
                    const isFail = isPropFailed(p.status, p.is_rule_breached) || isPropFailed(fa.status);
                    return (
                      <option key={p.id} value={`phase:${p.id}`}>
                        {fa.name} · {p.name} ({fa.prop_firm_name}) {isFail ? '[FAILED]' : ''}
                      </option>
                    );
                  }))}
                </optgroup>
              </select>
            </div>

            {/* Live Analytics Impact Stats */}
            {matchedPersonal && (
              <div style={{ background: 'var(--bg-input)', padding: '12px 14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12px' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Account:</span>
                  <div style={{ fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>{matchedPersonal.name}</div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Broker / Currency:</span>
                  <div className="mono" style={{ fontWeight: 700, marginTop: '2px' }}>{matchedPersonal.broker || 'Personal'} ({matchedPersonal.currency})</div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Trade Impact:</span>
                  <div className="mono" style={{ fontWeight: 800, color: isProfitable ? 'var(--profit)' : 'var(--loss)', marginTop: '2px' }}>
                    {formatCurrency(effectiveNetPnlNum)}
                  </div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Updated Balance:</span>
                  <div className="mono" style={{ fontWeight: 800, color: 'var(--accent-primary)', marginTop: '2px' }}>
                    ${(
                      (matchedPersonal.current_balance || matchedPersonal.initial_balance) - (trade.account_id === matchedPersonal.id ? trade.net_pnl : 0) + (assignedTargetType === 'personal' && assignedTargetId === matchedPersonal.id ? effectiveNetPnlNum : 0)
                    ).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>
            )}

            {matchedPhase && (
              <div style={{ background: 'var(--bg-input)', padding: '12px 14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase', fontWeight: 800 }}>Funded Phase</span>
                    <div style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{matchedPhase.parentAccount?.name} · {matchedPhase.name}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '10px', textTransform: 'uppercase', fontWeight: 800 }}>Account Balance</span>
                    <div className="mono" style={{ fontWeight: 800, color: 'var(--accent-primary)', fontSize: '13px' }}>
                      ${(
                        (matchedPhase.current_balance || matchedPhase.starting_balance) - (trade.funded_phase_id === matchedPhase.id ? trade.net_pnl : 0) + (assignedTargetType === 'phase' && assignedTargetId === matchedPhase.id ? effectiveNetPnlNum : 0)
                      ).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>

                {/* Target Progress Bar */}
                {matchedPhase.profit_target_amount && matchedPhase.profit_target_amount > 0 && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Target Progress:</span>
                      <span className="mono" style={{ fontWeight: 800, color: 'var(--profit)' }}>
                        {matchedPhase.profit_progress_percent?.toFixed(1)}% (${matchedPhase.profit_remaining?.toFixed(2)} remaining)
                      </span>
                    </div>
                    <div style={{ height: '6px', background: 'var(--bg-card)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, Math.max(0, matchedPhase.profit_progress_percent || 0))}%`, height: '100%', background: 'var(--profit)', borderRadius: '3px' }} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Editable Execution Audit Record Card */}
          <div className="card" style={{ padding: '18px', background: 'var(--bg-card-alt)', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', letterSpacing: '0.06em' }}>
                <Shield size={14} color="var(--accent-primary)" />
                <span>Execution Audit Record</span>
                {trade.is_mock ? <span className="badge badge-amber" style={{ fontSize: '9px', padding: '1px 5px' }}>DEV DATA</span> : null}
              </div>
              <button
                type="button"
                onClick={handleResetAudit}
                className="btn btn-ghost"
                style={{ padding: '2px 8px', fontSize: '11px', height: '24px', display: 'flex', alignItems: 'center', gap: '4px' }}
                title="Reset execution fields to loaded values"
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Row 1: Symbol, Direction, Volume */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1.3fr 1.1fr', gap: '10px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '11px' }}>Symbol *</label>
                  <input
                    type="text"
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                    className="input mono"
                    placeholder="e.g. EURUSD"
                    style={{ fontWeight: 800, letterSpacing: '0.04em' }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '11px' }}>Direction</label>
                  <div style={{ display: 'flex', gap: '4px', height: '38px', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => setDirection('BUY')}
                      className={`btn ${direction === 'BUY' ? 'btn-profit' : 'btn-secondary'}`}
                      style={{
                        flex: 1,
                        padding: '6px 4px',
                        fontSize: '11px',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '3px',
                        background: direction === 'BUY' ? 'rgba(34, 197, 94, 0.2)' : 'var(--bg-card)',
                        color: direction === 'BUY' ? 'var(--profit)' : 'var(--text-muted)',
                        borderColor: direction === 'BUY' ? 'var(--profit)' : 'var(--border-color)'
                      }}
                    >
                      <ArrowUpRight size={13} strokeWidth={2.5} />
                      <span>BUY</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDirection('SELL')}
                      className={`btn ${direction === 'SELL' ? 'btn-loss' : 'btn-secondary'}`}
                      style={{
                        flex: 1,
                        padding: '6px 4px',
                        fontSize: '11px',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '3px',
                        background: direction === 'SELL' ? 'rgba(239, 68, 68, 0.2)' : 'var(--bg-card)',
                        color: direction === 'SELL' ? 'var(--loss)' : 'var(--text-muted)',
                        borderColor: direction === 'SELL' ? 'var(--loss)' : 'var(--border-color)'
                      }}
                    >
                      <ArrowDownRight size={13} strokeWidth={2.5} />
                      <span>SELL</span>
                    </button>
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '11px' }}>Lots</label>
                  <input
                    type="number"
                    step="0.01"
                    value={volume}
                    onChange={(e) => setVolume(e.target.value)}
                    className="input mono"
                    placeholder="Lots"
                  />
                </div>
              </div>

              {/* Row 2: Entry & Exit Prices */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '11px' }}>Entry Price</label>
                  <input
                    type="number"
                    step="any"
                    value={entryPrice}
                    onChange={(e) => setEntryPrice(e.target.value)}
                    className="input mono"
                    placeholder="Entry price"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '11px' }}>Exit Price</label>
                  <input
                    type="number"
                    step="any"
                    value={exitPrice}
                    onChange={(e) => setExitPrice(e.target.value)}
                    className="input mono"
                    placeholder="Exit price"
                  />
                </div>
              </div>

              {/* Row 3: Stop Loss & Take Profit */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '11px' }}>Stop Loss</label>
                  <input
                    type="number"
                    step="any"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    className="input mono"
                    placeholder="None"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '11px' }}>Take Profit</label>
                  <input
                    type="number"
                    step="any"
                    value={takeProfit}
                    onChange={(e) => setTakeProfit(e.target.value)}
                    className="input mono"
                    placeholder="None"
                  />
                </div>
              </div>

              {/* Row 4: Financial Breakdown: Gross Profit, Commission, Swap, Net P&L */}
              <div style={{ background: 'var(--bg-input)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '10px', textTransform: 'uppercase' }}>Gross ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={grossProfit}
                      onChange={(e) => setGrossProfit(e.target.value)}
                      className="input mono"
                      placeholder="0.00"
                      style={{ fontSize: '12px', padding: '6px 8px' }}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '10px', textTransform: 'uppercase' }}>Commission ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={commission}
                      onChange={(e) => setCommission(e.target.value)}
                      className="input mono"
                      placeholder="0.00"
                      style={{ fontSize: '12px', padding: '6px 8px' }}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '10px', textTransform: 'uppercase' }}>Swap ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={swap}
                      onChange={(e) => setSwap(e.target.value)}
                      className="input mono"
                      placeholder="0.00"
                      style={{ fontSize: '12px', padding: '6px 8px' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '6px', borderTop: '1px dashed var(--border-color)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>Net P&L ($):</span>
                    <input
                      type="number"
                      step="0.01"
                      value={netPnl}
                      onChange={(e) => setNetPnl(e.target.value)}
                      className="input mono"
                      placeholder="0.00"
                      style={{
                        width: '120px',
                        fontWeight: 800,
                        fontSize: '13px',
                        padding: '4px 8px',
                        color: effectiveNetPnlNum >= 0 ? 'var(--profit)' : 'var(--loss)'
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoCalcNetPnl}
                    className="btn btn-secondary"
                    style={{ fontSize: '10px', padding: '3px 8px', height: '24px', display: 'flex', alignItems: 'center', gap: '4px' }}
                    title="Auto-calculate: Gross + Commission + Swap"
                  >
                    <Calculator size={11} />
                    <span>Auto-Sum</span>
                  </button>
                </div>
              </div>

              {/* Row 5: Timestamps */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={12} color="var(--text-muted)" />
                    <span>Open Time</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className="input mono"
                    style={{ fontSize: '11px', padding: '6px 8px' }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={12} color="var(--text-muted)" />
                    <span>Close Time</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className="input mono"
                    style={{ fontSize: '11px', padding: '6px 8px' }}
                  />
                </div>
              </div>

              {/* Technical Audit Identifier Footnote */}
              {(trade.mt5_position_id || trade.mt5_order_id || trade.mt5_deal_id) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', fontSize: '10px', color: 'var(--text-muted)', paddingTop: '4px' }}>
                  {trade.mt5_position_id && <span>Pos ID: <strong className="mono">{trade.mt5_position_id}</strong></span>}
                  {trade.mt5_order_id && <span>• Order: <strong className="mono">{trade.mt5_order_id}</strong></span>}
                  {trade.mt5_deal_id && <span>• Deal: <strong className="mono">{trade.mt5_deal_id}</strong></span>}
                  {trade.mt5_magic ? <span>• Magic: <strong className="mono">{trade.mt5_magic}</strong></span> : null}
                </div>
              )}
            </div>
          </div>

          {/* Journal Risk & Manual Overrides */}
          <div className="card" style={{ padding: '18px' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '14px', letterSpacing: '0.06em' }}>
              Risk Calculation & R-Multiple
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Risk Amount ($)</label>
                <input
                  type="number"
                  placeholder="e.g. 150"
                  value={initialRiskAmount}
                  onChange={(e) => setInitialRiskAmount(e.target.value)}
                  className="input mono"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Calculated R</label>
                <div className="input mono" style={{ background: 'var(--bg-card-alt)', fontWeight: 800, color: isProfitable ? 'var(--profit)' : 'var(--loss)' }}>
                  {formatRMultiple(dynamicRMultiple)}
                </div>
              </div>
            </div>
          </div>

          {/* Multi-Timeframe Screenshot Panel (HTF, Entry, Outcome, Custom) */}
          <div className="card" style={{ padding: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', letterSpacing: '0.06em' }}>
                <ImageIcon size={14} color="var(--accent-primary)" />
                <span>Multi-Timeframe Chart Analysis</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span className="badge badge-profit" style={{ fontSize: '10px' }}>
                  {screenshots.length} {screenshots.length === 1 ? 'Frame' : 'Frames'} Attached
                </span>
                {screenshots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setViewerInitialTag(screenshots[0].timeframe_tag);
                      setIsViewingScreenshot(true);
                    }}
                    className="btn btn-ghost"
                    style={{ padding: '2px 6px', fontSize: '11px', color: 'var(--accent-primary)' }}
                    title="Open Fullscreen Lightbox & Split Comparison"
                  >
                    <Eye size={13} />
                    <span>View All</span>
                  </button>
                )}
              </div>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              accept="image/png,image/jpeg,image/webp"
              style={{ display: 'none' }}
              onChange={handleFileUpload}
            />

            {/* 3 Dedicated Slots: HTF, Entry, Outcome */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              {[
                { tag: 'htf', label: 'HTF Context', icon: '🌐', subtitle: '4H / Daily Bias' },
                { tag: 'entry', label: 'Entry Trigger', icon: '🎯', subtitle: '5m / 15m Execution' },
                { tag: 'outcome', label: 'Outcome / Exit', icon: '🏁', subtitle: 'Management / Result' }
              ].map(slot => {
                const attached = screenshots.find(s => s.timeframe_tag === slot.tag);
                return (
                  <div
                    key={slot.tag}
                    style={{
                      background: 'var(--bg-input)',
                      border: '1px solid',
                      borderColor: attached ? 'var(--border-color)' : 'var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '8px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      position: 'relative'
                    }}
                  >
                    {/* Slot Title */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        <span>{slot.icon}</span>
                        <span>{slot.label}</span>
                      </div>
                      {attached && (
                        <div style={{ display: 'flex', gap: '2px' }}>
                          <button
                            type="button"
                            onClick={() => handleUploadForTag(slot.tag)}
                            className="btn btn-ghost"
                            style={{ padding: '2px 4px', fontSize: '10px' }}
                            title="Replace image"
                          >
                            <RefreshCw size={11} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteScreenshot(attached.id, slot.tag)}
                            className="btn btn-ghost"
                            style={{ padding: '2px 4px', fontSize: '10px', color: 'var(--loss)' }}
                            title="Delete image"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Slot Body: Image Thumbnail or Upload Dropzone */}
                    {attached ? (
                      <div
                        onClick={() => {
                          setViewerInitialTag(slot.tag);
                          setIsViewingScreenshot(true);
                        }}
                        style={{
                          height: '95px',
                          borderRadius: 'var(--radius-sm)',
                          overflow: 'hidden',
                          background: '#070a12',
                          cursor: 'pointer',
                          position: 'relative',
                          border: '1px solid rgba(255, 255, 255, 0.08)'
                        }}
                      >
                        <img
                          src={attached.dataUrl}
                          alt={slot.label}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: 'rgba(0,0,0,0.55)',
                            opacity: 0,
                            transition: 'opacity 0.2s',
                            color: '#fff',
                            gap: '4px',
                            fontSize: '11px',
                            fontWeight: 700
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                          onMouseLeave={(e) => (e.currentTarget.style.opacity = '0')}
                        >
                          <Eye size={13} />
                          <span>View Full</span>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => handleUploadForTag(slot.tag)}
                        style={{
                          height: '95px',
                          border: '1.5px dashed var(--border-color)',
                          borderRadius: 'var(--radius-sm)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          background: 'transparent',
                          transition: 'all 0.15s ease',
                          padding: '6px',
                          textAlign: 'center'
                        }}
                      >
                        <ImageIcon size={18} color="var(--text-muted)" style={{ marginBottom: '4px' }} />
                        <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                          Attach {slot.label}
                        </span>
                        <span style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          or Ctrl+V Paste
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Extra Custom Frames if any */}
            {screenshots.filter(s => !['htf', 'entry', 'outcome'].includes(s.timeframe_tag)).length > 0 && (
              <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Additional Charts:
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {screenshots.filter(s => !['htf', 'entry', 'outcome'].includes(s.timeframe_tag)).map(customSs => (
                    <div
                      key={customSs.id || customSs.filename}
                      style={{
                        position: 'relative',
                        width: '80px',
                        height: '60px',
                        borderRadius: 'var(--radius-sm)',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        border: '1px solid var(--border-color)'
                      }}
                      onClick={() => {
                        setViewerInitialTag(customSs.timeframe_tag);
                        setIsViewingScreenshot(true);
                      }}
                    >
                      <img src={customSs.dataUrl} alt="Custom" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Strategy Playbook, Rules Checklist, Psychology & Notes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Strategy Selection & Rule Adherence Checklist */}
          <div className="card" style={{ padding: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', letterSpacing: '0.06em' }}>
                <Target size={14} color="var(--accent-primary)" />
                <span>Strategy Rules & Process Compliance</span>
              </div>
              {totalRules > 0 && (
                <span className={`badge ${compliancePct === 100 ? 'badge-profit' : compliancePct >= 60 ? 'badge-amber' : 'badge-loss'}`} style={{ fontSize: '10px' }}>
                  {followedCount}/{totalRules} Rules Followed ({compliancePct.toFixed(0)}%)
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Strategy Playbook</label>
              <select
                value={selectedStrategyId}
                onChange={(e) => handleStrategyChange(e.target.value)}
                className="select"
              >
                <option value="">-- No Strategy Assigned --</option>
                {strategies.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            {/* Checklist items */}
            {activeRules.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: 'var(--bg-input)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Check rules followed in this execution:
                </div>
                {activeRules.map((rule, idx) => (
                  <label
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      fontSize: '12px',
                      cursor: 'pointer',
                      padding: '4px 0',
                      color: rule.followed ? 'var(--text-primary)' : 'var(--text-muted)'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={rule.followed}
                      onChange={() => handleToggleRule(idx)}
                      style={{ cursor: 'pointer', accentColor: 'var(--accent-primary)' }}
                    />
                    <span style={{ textDecoration: rule.followed ? 'none' : 'none', fontWeight: rule.followed ? 600 : 400 }}>
                      {rule.ruleText}
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic', padding: '8px 0' }}>
                Select a strategy above to check off execution rules.
              </div>
            )}
          </div>

          {/* Setup, Entry & Exit Quality */}
          <div className="card" style={{ padding: '18px' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '14px', letterSpacing: '0.06em' }}>
              Execution Breakdown
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Setup Pattern / Model</label>
                <input
                  type="text"
                  placeholder="e.g. Fair Value Gap, Liquidity Sweep, Breakout"
                  value={setup}
                  onChange={(e) => setSetup(e.target.value)}
                  className="input"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Market Condition</label>
                <select value={marketCondition} onChange={(e) => setMarketCondition(e.target.value)} className="select">
                  <option value="Trending">Trending Clean</option>
                  <option value="Ranging">Ranging / Choppy</option>
                  <option value="High Volatility">High Volatility / News</option>
                  <option value="Reversal">Key Level Reversal</option>
                  <option value="Low Volume">Low Volume / Asian Session</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Entry Reason</label>
                <input
                  type="text"
                  placeholder="Why did you enter at this level?"
                  value={entryReason}
                  onChange={(e) => setEntryReason(e.target.value)}
                  className="input"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Exit Reason</label>
                <input
                  type="text"
                  placeholder="TP hit, trailing stop, invalidated..."
                  value={exitReason}
                  onChange={(e) => setExitReason(e.target.value)}
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Psychology & Discipline Ratings */}
          <div className="card" style={{ padding: '18px' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '14px', letterSpacing: '0.06em' }}>
              Psychology & Mindset
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '14px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Emotion Before</label>
                <select value={emotionBefore} onChange={(e) => setEmotionBefore(e.target.value)} className="select">
                  {emotionsList.map(e => (
                    <option key={e} value={e}>{e}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Emotion During</label>
                <select value={emotionDuring} onChange={(e) => setEmotionDuring(e.target.value)} className="select">
                  {emotionsList.map(e => (
                    <option key={e} value={e}>{e}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Emotion After</label>
                <select value={emotionAfter} onChange={(e) => setEmotionAfter(e.target.value)} className="select">
                  {emotionsList.map(e => (
                    <option key={e} value={e}>{e}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Confidence Level:</span>
                  <strong className="mono">{confidence}/10</strong>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={confidence}
                  onChange={(e) => setConfidence(parseInt(e.target.value, 10))}
                  style={{ width: '100%', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Discipline Rating:</span>
                  <strong className="mono">{discipline}/10</strong>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={discipline}
                  onChange={(e) => setDiscipline(parseInt(e.target.value, 10))}
                  style={{ width: '100%', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
                />
              </div>
            </div>
          </div>

          {/* Reflections & Notes */}
          <div className="card" style={{ padding: '18px' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '14px', letterSpacing: '0.06em' }}>
              Reflections & Self-Coaching
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">What Went Well</label>
                <input
                  type="text"
                  placeholder="Waited for confirmation, stuck to stop loss..."
                  value={whatWentWell}
                  onChange={(e) => setWhatWentWell(e.target.value)}
                  className="input"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">What Went Wrong / Mistake</label>
                <input
                  type="text"
                  placeholder="Entered too early, moved stop loss..."
                  value={whatWentWrong}
                  onChange={(e) => setWhatWentWrong(e.target.value)}
                  className="input"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Key Lesson Learned</label>
                <input
                  type="text"
                  placeholder="Key takeaway to apply next time..."
                  value={lessonLearned}
                  onChange={(e) => setLessonLearned(e.target.value)}
                  className="input"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Additional Trade Notes</label>
                <textarea
                  placeholder="Additional context, higher timeframe narrative..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="textarea"
                  style={{ minHeight: '60px' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Timeframe Screenshot Viewer Lightbox */}
      {isViewingScreenshot && screenshots.length > 0 && (
        <ScreenshotViewerModal
          isOpen={isViewingScreenshot}
          onClose={() => setIsViewingScreenshot(false)}
          screenshots={screenshots}
          initialTag={viewerInitialTag}
          tradeSymbol={trade?.symbol || 'Trade'}
          onReplace={(tag) => handleUploadForTag(tag)}
          onDelete={(screenshotId, tag) => handleDeleteScreenshot(screenshotId, tag)}
        />
      )}
    </Modal>
  );
};
