import fs from 'fs';
import { getDatabase } from '../database/connection';
import { TradeRepository } from '../database/repositories/trade-repo';

export class CsvExportService {
  static exportTradesCsv(destinationPath: string, accountId?: string, fundedPhaseId?: string): { success: boolean; rowsCount: number } {
    const { trades } = TradeRepository.getTrades({
      accountId,
      fundedPhaseId,
      limit: 100000,
      offset: 0
    });

    const headers = [
      'Trade ID',
      'Account / Phase',
      'Symbol',
      'Direction',
      'Lots',
      'Entry Price',
      'Exit Price',
      'Open Time',
      'Close Time',
      'Stop Loss',
      'Take Profit',
      'Gross Profit',
      'Commission',
      'Swap',
      'Net PnL',
      'R-Multiple',
      'Strategy',
      'Rules Followed',
      'Rules Total',
      'Compliance %',
      'Session',
      'Review Status',
      'Tags',
      'Mistakes',
      'Setup',
      'Entry Reason',
      'Exit Reason',
      'Notes'
    ];

    const escapeCsv = (str: any) => {
      if (str === null || str === undefined) return '';
      const s = String(str).replace(/"/g, '""');
      return `"${s}"`;
    };

    const lines: string[] = [headers.join(',')];

    for (const t of trades) {
      const fullTrade = TradeRepository.getTrade(t.id)!;
      const tagStr = (fullTrade.tags || []).map(tag => tag.name).join('; ');
      const mistakeStr = (fullTrade.mistakes || []).map(m => m.name).join('; ');
      const accountPhase = fullTrade.account_name || fullTrade.funded_phase_name || 'Unassigned';

      lines.push([
        escapeCsv(fullTrade.id),
        escapeCsv(accountPhase),
        escapeCsv(fullTrade.symbol),
        escapeCsv(fullTrade.direction),
        escapeCsv(fullTrade.manual_volume ?? fullTrade.volume),
        escapeCsv(fullTrade.manual_entry_price ?? fullTrade.entry_price),
        escapeCsv(fullTrade.manual_exit_price ?? fullTrade.exit_price),
        escapeCsv(fullTrade.open_time),
        escapeCsv(fullTrade.close_time),
        escapeCsv(fullTrade.manual_stop_loss ?? fullTrade.stop_loss),
        escapeCsv(fullTrade.manual_take_profit ?? fullTrade.take_profit),
        escapeCsv(fullTrade.gross_profit),
        escapeCsv(fullTrade.commission),
        escapeCsv(fullTrade.swap),
        escapeCsv(fullTrade.net_pnl),
        escapeCsv(fullTrade.r_multiple),
        escapeCsv(fullTrade.strategy_name),
        escapeCsv(fullTrade.rules_followed_count),
        escapeCsv(fullTrade.rules_total_count),
        escapeCsv(fullTrade.rules_compliance_percent?.toFixed(1)),
        escapeCsv(fullTrade.session),
        escapeCsv(fullTrade.review_status),
        escapeCsv(tagStr),
        escapeCsv(mistakeStr),
        escapeCsv(fullTrade.setup),
        escapeCsv(fullTrade.entry_reason),
        escapeCsv(fullTrade.exit_reason),
        escapeCsv(fullTrade.notes)
      ].join(','));
    }

    fs.writeFileSync(destinationPath, lines.join('\n'), 'utf8');
    return { success: true, rowsCount: trades.length };
  }

  static exportJournalCsv(destinationPath: string): { success: boolean; rowsCount: number } {
    const { trades } = TradeRepository.getTrades({ limit: 100000 });
    const headers = [
      'Trade ID',
      'Date',
      'Symbol',
      'Net PnL',
      'Emotion Before',
      'Emotion During',
      'Emotion After',
      'Confidence (1-10)',
      'Discipline (1-10)',
      'What Went Well',
      'What Went Wrong',
      'Lesson Learned',
      'Notes'
    ];

    const escapeCsv = (str: any) => {
      if (str === null || str === undefined) return '';
      const s = String(str).replace(/"/g, '""');
      return `"${s}"`;
    };

    const lines: string[] = [headers.join(',')];

    for (const t of trades) {
      const ft = TradeRepository.getTrade(t.id)!;
      lines.push([
        escapeCsv(ft.id),
        escapeCsv(ft.close_time),
        escapeCsv(ft.symbol),
        escapeCsv(ft.net_pnl),
        escapeCsv(ft.emotion_before),
        escapeCsv(ft.emotion_during),
        escapeCsv(ft.emotion_after),
        escapeCsv(ft.confidence),
        escapeCsv(ft.discipline),
        escapeCsv(ft.what_went_well),
        escapeCsv(ft.what_went_wrong),
        escapeCsv(ft.lesson_learned),
        escapeCsv(ft.notes)
      ].join(','));
    }

    fs.writeFileSync(destinationPath, lines.join('\n'), 'utf8');
    return { success: true, rowsCount: trades.length };
  }
}
