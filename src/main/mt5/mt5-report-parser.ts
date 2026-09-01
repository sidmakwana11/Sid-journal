import { RawMT5Trade } from './types';

/**
 * Parses MetaTrader 5 HTML Statement Reports or CSV files into RawMT5Trade array.
 */
export class MT5ReportParser {
  /**
   * Parse an MT5 HTML report string
   */
  static parseHtmlReport(htmlContent: string): { broker?: string; accountNumber?: string; trades: RawMT5Trade[] } {
    const trades: RawMT5Trade[] = [];
    let broker: string | undefined;
    let accountNumber: string | undefined;

    try {
      // Extract Broker & Account Info from header if present
      const accountMatch = htmlContent.match(/Account:\s*([0-9]+)/i) || htmlContent.match(/Login:\s*([0-9]+)/i);
      if (accountMatch && accountMatch[1]) {
        accountNumber = accountMatch[1].trim();
      }

      const brokerMatch = htmlContent.match(/Company:\s*([^<\n\r]+)/i) || htmlContent.match(/Broker:\s*([^<\n\r]+)/i);
      if (brokerMatch && brokerMatch[1]) {
        broker = brokerMatch[1].trim();
      }

      // Look for table rows with trade data
      // Typical MT5 HTML report has rows:
      // Time, Position, Symbol, Type, Volume, Price, S / L, T / P, Time, Price, Commission, Swap, Profit
      const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
      let match: RegExpExecArray | null;

      while ((match = rowRegex.exec(htmlContent)) !== null) {
        const rowContent = match[1];
        // Strip HTML tags to get cell text
        const cells = rowContent
          .split(/<\/td>|<\/th>/gi)
          .map(cell => cell.replace(/<[^>]*>/g, '').trim())
          .filter(c => c.length > 0);

        if (cells.length >= 10) {
          // Check if this row looks like a trade record
          // e.g. [2026.08.15 14:30:00, 1234567, XAUUSD, buy, 0.50, 2415.50, ...]
          const potentialDate = cells[0];
          const potentialPositionId = cells[1];
          const potentialSymbol = cells[2];
          const potentialType = cells[3]?.toLowerCase();

          if (
            (potentialDate.includes('.') || potentialDate.includes('-') || potentialDate.includes('/')) &&
            (potentialType === 'buy' || potentialType === 'sell' || potentialType === 'buy limit' || potentialType === 'sell limit') &&
            potentialSymbol && potentialSymbol.length >= 2
          ) {
            const volume = parseFloat(cells[4]) || 0.1;
            const entryPrice = parseFloat(cells[5]) || 0;
            const exitPrice = cells.length >= 10 ? parseFloat(cells[9]) || entryPrice : entryPrice;
            const profit = parseFloat(cells[cells.length - 1]?.replace(/[\s,$]/g, '')) || 0;
            const commission = parseFloat(cells[cells.length - 3]?.replace(/[\s,$]/g, '')) || 0;
            const swap = parseFloat(cells[cells.length - 2]?.replace(/[\s,$]/g, '')) || 0;
            const closeTime = cells.length >= 9 && (cells[8].includes('.') || cells[8].includes('-')) ? cells[8] : potentialDate;

            // Format ISO date
            const parseDate = (dStr: string) => {
              try {
                const norm = dStr.replace(/\./g, '-');
                return new Date(norm).toISOString();
              } catch {
                return new Date().toISOString();
              }
            };

            trades.push({
              position_id: potentialPositionId || `mt5_rep_${Date.now()}_${trades.length}`,
              deal_id: potentialPositionId || `deal_${Date.now()}_${trades.length}`,
              symbol: potentialSymbol.toUpperCase(),
              direction: potentialType.includes('buy') ? 'BUY' : 'SELL',
              volume: volume,
              entry_price: entryPrice,
              exit_price: exitPrice,
              open_time: parseDate(potentialDate),
              close_time: parseDate(closeTime),
              gross_profit: profit,
              commission: commission,
              swap: swap,
              net_pnl: profit + commission + swap,
              account_number: accountNumber,
              broker_name: broker
            });
          }
        }
      }
    } catch (err) {
      console.error('Error parsing MT5 HTML report:', err);
    }

    return { broker, accountNumber, trades };
  }

  /**
   * Parse an MT5 CSV / TSV export string
   */
  static parseCsvReport(csvContent: string): { broker?: string; accountNumber?: string; trades: RawMT5Trade[] } {
    const trades: RawMT5Trade[] = [];
    const lines = csvContent.split(/\r?\n/);
    let broker: string | undefined;
    let accountNumber: string | undefined;

    const parseIsoDate = (dStr: string) => {
      try {
        const norm = dStr.replace(/\./g, '-').trim();
        return new Date(norm).toISOString();
      } catch {
        return new Date().toISOString();
      }
    };

    for (const line of lines) {
      if (!line.trim()) continue;

      // Extract account info from header lines
      if (line.toLowerCase().includes('account:')) {
        const m = line.match(/account:\s*([0-9]+)/i);
        if (m) accountNumber = m[1];
      }
      if (line.toLowerCase().includes('company:') || line.toLowerCase().includes('broker:')) {
        const parts = line.split(/[,;\t]/);
        if (parts.length > 1) broker = parts[1].trim();
      }

      // Split CSV / TSV / Semicolon
      const cols = line.split(/[,;\t]/).map(c => c.replace(/^["']|["']$/g, '').trim());
      if (cols.length >= 8) {
        const dateStr = cols[0];
        const positionId = cols[1];
        const symbol = cols[2];
        const type = cols[3]?.toLowerCase();

        if (
          (dateStr.includes('.') || dateStr.includes('-') || dateStr.includes('/')) &&
          (type === 'buy' || type === 'sell') &&
          symbol && symbol.length >= 2
        ) {
          const volume = parseFloat(cols[4]) || 0.1;
          const entryPrice = parseFloat(cols[5]) || 0;
          const exitPrice = cols.length >= 9 ? parseFloat(cols[8]) || entryPrice : entryPrice;
          const profit = parseFloat(cols[cols.length - 1]?.replace(/[\s,$]/g, '')) || 0;
          const commission = parseFloat(cols[cols.length - 3]?.replace(/[\s,$]/g, '')) || 0;
          const swap = parseFloat(cols[cols.length - 2]?.replace(/[\s,$]/g, '')) || 0;
          const closeTime = cols.length >= 8 && (cols[7].includes('.') || cols[7].includes('-')) ? cols[7] : dateStr;

          trades.push({
            position_id: positionId || `csv_${Date.now()}_${trades.length}`,
            deal_id: positionId || `csv_deal_${Date.now()}_${trades.length}`,
            symbol: symbol.toUpperCase(),
            direction: type === 'buy' ? 'BUY' : 'SELL',
            volume: volume,
            entry_price: entryPrice,
            exit_price: exitPrice,
            open_time: parseIsoDate(dateStr),
            close_time: parseIsoDate(closeTime),
            gross_profit: profit,
            commission: commission,
            swap: swap,
            net_pnl: profit + commission + swap,
            account_number: accountNumber,
            broker_name: broker
          });
        }
      }
    }

    return { broker, accountNumber, trades };
  }
}
