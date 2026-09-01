import fs from 'fs';
import path from 'path';

export interface MT5ServerItem {
  server: string;
  broker: string;
  category: 'Prop Firm' | 'Forex Broker' | 'Crypto / Multi-Asset' | 'Custom';
  type: 'live' | 'demo' | 'eval';
  description?: string;
}

export const POPULAR_MT5_SERVERS: MT5ServerItem[] = [
  // --- FTMO ---
  { server: 'FTMO-Server', broker: 'FTMO', category: 'Prop Firm', type: 'live', description: 'FTMO Live Trading Server' },
  { server: 'FTMO-Server2', broker: 'FTMO', category: 'Prop Firm', type: 'live', description: 'FTMO Live 2 Server' },
  { server: 'FTMO-Server3', broker: 'FTMO', category: 'Prop Firm', type: 'live', description: 'FTMO Live 3 Server' },
  { server: 'FTMO-Demo', broker: 'FTMO', category: 'Prop Firm', type: 'demo', description: 'FTMO Free Trial & Demo' },
  { server: 'FTMO-Demo2', broker: 'FTMO', category: 'Prop Firm', type: 'demo', description: 'FTMO Evaluation & Demo 2' },

  // --- Funding Pips ---
  { server: 'FundingPips-Server', broker: 'Funding Pips', category: 'Prop Firm', type: 'live', description: 'Funding Pips Live Server' },
  { server: 'FundingPips-Demo', broker: 'Funding Pips', category: 'Prop Firm', type: 'demo', description: 'Funding Pips Evaluation Server' },
  { server: 'BlackBull-Live', broker: 'Funding Pips', category: 'Prop Firm', type: 'live', description: 'BlackBull Markets Live' },
  { server: 'BlackBull-Demo', broker: 'Funding Pips', category: 'Prop Firm', type: 'demo', description: 'BlackBull Markets Demo' },
  { server: 'PurpleTrading-Live', broker: 'Funding Pips', category: 'Prop Firm', type: 'live', description: 'Purple Trading Live' },

  // --- FundedNext ---
  { server: 'FundedNext-Server', broker: 'FundedNext', category: 'Prop Firm', type: 'live', description: 'FundedNext Main Server' },
  { server: 'FundedNext-Demo', broker: 'FundedNext', category: 'Prop Firm', type: 'demo', description: 'FundedNext Evaluation Server' },
  { server: 'GrowthNext-Server', broker: 'FundedNext', category: 'Prop Firm', type: 'live', description: 'GrowthNext Server' },
  { server: 'GrowthNext-Demo', broker: 'FundedNext', category: 'Prop Firm', type: 'demo', description: 'GrowthNext Demo Server' },
  { server: 'Incenteco-Server', broker: 'FundedNext', category: 'Prop Firm', type: 'live', description: 'Incenteco Trading Server' },
  { server: 'Incenteco-Demo', broker: 'FundedNext', category: 'Prop Firm', type: 'demo', description: 'Incenteco Demo Server' },

  // --- IC Markets ---
  { server: 'ICMarketsSC-Live01', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 01' },
  { server: 'ICMarketsSC-Live02', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 02' },
  { server: 'ICMarketsSC-Live03', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 03' },
  { server: 'ICMarketsSC-Live04', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 04' },
  { server: 'ICMarketsSC-Live05', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 05' },
  { server: 'ICMarketsSC-Live06', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 06' },
  { server: 'ICMarketsSC-Live07', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 07' },
  { server: 'ICMarketsSC-Live08', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 08' },
  { server: 'ICMarketsSC-Live09', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 09' },
  { server: 'ICMarketsSC-Live10', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 10' },
  { server: 'ICMarketsSC-Live11', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 11' },
  { server: 'ICMarketsSC-Live12', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 12' },
  { server: 'ICMarketsSC-Live14', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 14' },
  { server: 'ICMarketsSC-Live15', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Global Live 15' },
  { server: 'ICMarketsSC-Demo', broker: 'IC Markets', category: 'Forex Broker', type: 'demo', description: 'IC Markets Global Demo' },
  { server: 'ICMarketsSC-Demo02', broker: 'IC Markets', category: 'Forex Broker', type: 'demo', description: 'IC Markets Global Demo 02' },
  { server: 'ICMarketsEU-Live01', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Europe Live 01' },
  { server: 'ICMarketsEU-Live02', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Europe Live 02' },
  { server: 'ICMarketsEU-Demo', broker: 'IC Markets', category: 'Forex Broker', type: 'demo', description: 'IC Markets Europe Demo' },
  { server: 'ICMarkets-Live', broker: 'IC Markets', category: 'Forex Broker', type: 'live', description: 'IC Markets Standard Live' },
  { server: 'ICMarkets-Demo', broker: 'IC Markets', category: 'Forex Broker', type: 'demo', description: 'IC Markets Standard Demo' },

  // --- Exness ---
  { server: 'Exness-MT5Real', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 01' },
  { server: 'Exness-MT5Real2', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 02' },
  { server: 'Exness-MT5Real3', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 03' },
  { server: 'Exness-MT5Real4', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 04' },
  { server: 'Exness-MT5Real5', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 05' },
  { server: 'Exness-MT5Real6', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 06' },
  { server: 'Exness-MT5Real7', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 07' },
  { server: 'Exness-MT5Real8', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 08' },
  { server: 'Exness-MT5Real9', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 09' },
  { server: 'Exness-MT5Real10', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 10' },
  { server: 'Exness-MT5Real11', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 11' },
  { server: 'Exness-MT5Real12', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 12' },
  { server: 'Exness-MT5Real14', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 14' },
  { server: 'Exness-MT5Real15', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 15' },
  { server: 'Exness-MT5Real16', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 16' },
  { server: 'Exness-MT5Real17', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 17' },
  { server: 'Exness-MT5Real18', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 18' },
  { server: 'Exness-MT5Real19', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 19' },
  { server: 'Exness-MT5Real20', broker: 'Exness', category: 'Forex Broker', type: 'live', description: 'Exness Real Trading 20' },
  { server: 'Exness-MT5Trial', broker: 'Exness', category: 'Forex Broker', type: 'demo', description: 'Exness Trial Demo 01' },
  { server: 'Exness-MT5Trial2', broker: 'Exness', category: 'Forex Broker', type: 'demo', description: 'Exness Trial Demo 02' },
  { server: 'Exness-MT5Trial3', broker: 'Exness', category: 'Forex Broker', type: 'demo', description: 'Exness Trial Demo 03' },
  { server: 'Exness-MT5Trial4', broker: 'Exness', category: 'Forex Broker', type: 'demo', description: 'Exness Trial Demo 04' },
  { server: 'Exness-MT5Trial5', broker: 'Exness', category: 'Forex Broker', type: 'demo', description: 'Exness Trial Demo 05' },

  // --- Pepperstone ---
  { server: 'Pepperstone-MT5-Live01', broker: 'Pepperstone', category: 'Forex Broker', type: 'live', description: 'Pepperstone Live 01' },
  { server: 'Pepperstone-MT5-Live02', broker: 'Pepperstone', category: 'Forex Broker', type: 'live', description: 'Pepperstone Live 02' },
  { server: 'Pepperstone-MT5-Live03', broker: 'Pepperstone', category: 'Forex Broker', type: 'live', description: 'Pepperstone Live 03' },
  { server: 'Pepperstone-MT5-Live04', broker: 'Pepperstone', category: 'Forex Broker', type: 'live', description: 'Pepperstone Live 04' },
  { server: 'Pepperstone-MT5-Demo01', broker: 'Pepperstone', category: 'Forex Broker', type: 'demo', description: 'Pepperstone Demo 01' },
  { server: 'Pepperstone-MT5-Demo02', broker: 'Pepperstone', category: 'Forex Broker', type: 'demo', description: 'Pepperstone Demo 02' },

  // --- XM Global ---
  { server: 'XMGlobal-MT5', broker: 'XM Global', category: 'Forex Broker', type: 'live', description: 'XM Global Real 01' },
  { server: 'XMGlobal-MT5 2', broker: 'XM Global', category: 'Forex Broker', type: 'live', description: 'XM Global Real 02' },
  { server: 'XMGlobal-MT5 3', broker: 'XM Global', category: 'Forex Broker', type: 'live', description: 'XM Global Real 03' },
  { server: 'XMGlobal-MT5 4', broker: 'XM Global', category: 'Forex Broker', type: 'live', description: 'XM Global Real 04' },
  { server: 'XMGlobal-MT5 5', broker: 'XM Global', category: 'Forex Broker', type: 'live', description: 'XM Global Real 05' },
  { server: 'XMGlobal-MT5 6', broker: 'XM Global', category: 'Forex Broker', type: 'live', description: 'XM Global Real 06' },
  { server: 'XMGlobal-MT5 7', broker: 'XM Global', category: 'Forex Broker', type: 'live', description: 'XM Global Real 07' },
  { server: 'XMGlobal-MT5 Demo', broker: 'XM Global', category: 'Forex Broker', type: 'demo', description: 'XM Global Demo 01' },
  { server: 'XMGlobal-MT5 Demo 2', broker: 'XM Global', category: 'Forex Broker', type: 'demo', description: 'XM Global Demo 02' },

  // --- The5ers ---
  { server: 'The5ers-Live', broker: 'The5ers', category: 'Prop Firm', type: 'live', description: 'The 5%ers Live High Stakes' },
  { server: 'The5ers-Demo', broker: 'The5ers', category: 'Prop Firm', type: 'demo', description: 'The 5%ers Bootcamp / Evaluation' },
  { server: 'TradeHub-Live', broker: 'The5ers', category: 'Prop Firm', type: 'live', description: 'TradeHub Live Server' },
  { server: 'TradeHub-Demo', broker: 'The5ers', category: 'Prop Firm', type: 'demo', description: 'TradeHub Demo Server' },

  // --- Alpha Capital Group ---
  { server: 'AlphaCapitalMarkets-Live', broker: 'Alpha Capital', category: 'Prop Firm', type: 'live', description: 'Alpha Capital Markets Live' },
  { server: 'AlphaCapitalMarkets-Demo', broker: 'Alpha Capital', category: 'Prop Firm', type: 'demo', description: 'Alpha Capital Markets Evaluation' },
  { server: 'ACG-Live', broker: 'Alpha Capital', category: 'Prop Firm', type: 'live', description: 'ACG Live Server' },
  { server: 'ACG-Demo', broker: 'Alpha Capital', category: 'Prop Firm', type: 'demo', description: 'ACG Evaluation Server' },

  // --- Goat Funded Trader ---
  { server: 'GoatFundedTrader-Live', broker: 'Goat Funded Trader', category: 'Prop Firm', type: 'live', description: 'Goat Funded Trader Live' },
  { server: 'GoatFundedTrader-Demo', broker: 'Goat Funded Trader', category: 'Prop Firm', type: 'demo', description: 'Goat Funded Trader Evaluation' },

  // --- Blueberry Markets ---
  { server: 'BlueberryMarketsSVG-Live', broker: 'Blueberry Markets', category: 'Forex Broker', type: 'live', description: 'Blueberry Markets (SVG) LLC Live' },
  { server: 'BlueberryMarketsSVG-Demo', broker: 'Blueberry Markets', category: 'Forex Broker', type: 'demo', description: 'Blueberry Markets (SVG) LLC Demo' },
  { server: 'BlueberryMarkets-Live', broker: 'Blueberry Markets', category: 'Forex Broker', type: 'live', description: 'Blueberry Markets Live Direct' },
  { server: 'BlueberryMarkets-Live2', broker: 'Blueberry Markets', category: 'Forex Broker', type: 'live', description: 'Blueberry Markets Live 2' },
  { server: 'BlueberryMarkets-Demo', broker: 'Blueberry Markets', category: 'Forex Broker', type: 'demo', description: 'Blueberry Markets Demo' },
  { server: 'BlueberryMarketsMU-Live', broker: 'Blueberry Markets', category: 'Forex Broker', type: 'live', description: 'Blueberry Markets (MU) Live' },
  { server: 'BlueberryMarketsMU-Demo', broker: 'Blueberry Markets', category: 'Forex Broker', type: 'demo', description: 'Blueberry Markets (MU) Demo' },

  // --- Blueberry Funded ---
  { server: 'BlueberryMarketsSVG-Live', broker: 'Blueberry Funded', category: 'Prop Firm', type: 'live', description: 'Blueberry Funded Live Account' },
  { server: 'BlueberryMarketsSVG-Demo', broker: 'Blueberry Funded', category: 'Prop Firm', type: 'demo', description: 'Blueberry Funded Evaluation' },

  // --- Eightcap ---
  { server: 'Eightcap-Real', broker: 'Eightcap', category: 'Forex Broker', type: 'live', description: 'Eightcap Real 01' },
  { server: 'Eightcap-Real2', broker: 'Eightcap', category: 'Forex Broker', type: 'live', description: 'Eightcap Real 02' },
  { server: 'Eightcap-Real3', broker: 'Eightcap', category: 'Forex Broker', type: 'live', description: 'Eightcap Real 03' },
  { server: 'Eightcap-Demo', broker: 'Eightcap', category: 'Forex Broker', type: 'demo', description: 'Eightcap Demo Server' },

  // --- ThinkMarkets ---
  { server: 'ThinkMarkets-Live', broker: 'ThinkMarkets', category: 'Forex Broker', type: 'live', description: 'ThinkMarkets Live 01' },
  { server: 'ThinkMarkets-Live 2', broker: 'ThinkMarkets', category: 'Forex Broker', type: 'live', description: 'ThinkMarkets Live 02' },
  { server: 'ThinkMarkets-Demo', broker: 'ThinkMarkets', category: 'Forex Broker', type: 'demo', description: 'ThinkMarkets Demo Server' },

  // --- Tickmill ---
  { server: 'Tickmill-Live', broker: 'Tickmill', category: 'Forex Broker', type: 'live', description: 'Tickmill Live 01' },
  { server: 'Tickmill-Live02', broker: 'Tickmill', category: 'Forex Broker', type: 'live', description: 'Tickmill Live 02' },
  { server: 'Tickmill-Live03', broker: 'Tickmill', category: 'Forex Broker', type: 'live', description: 'Tickmill Live 03' },
  { server: 'Tickmill-Demo', broker: 'Tickmill', category: 'Forex Broker', type: 'demo', description: 'Tickmill Demo Server' },

  // --- Vantage Markets ---
  { server: 'VantageFXInternational-Live', broker: 'Vantage', category: 'Forex Broker', type: 'live', description: 'Vantage International Live 01' },
  { server: 'VantageFXInternational-Live 2', broker: 'Vantage', category: 'Forex Broker', type: 'live', description: 'Vantage International Live 02' },
  { server: 'VantageFXInternational-Live 3', broker: 'Vantage', category: 'Forex Broker', type: 'live', description: 'Vantage International Live 03' },
  { server: 'VantageFXInternational-Demo', broker: 'Vantage', category: 'Forex Broker', type: 'demo', description: 'Vantage International Demo' },

  // --- FBS ---
  { server: 'FBS-Real', broker: 'FBS', category: 'Forex Broker', type: 'live', description: 'FBS Real 01' },
  { server: 'FBS-Real-2', broker: 'FBS', category: 'Forex Broker', type: 'live', description: 'FBS Real 02' },
  { server: 'FBS-Real-3', broker: 'FBS', category: 'Forex Broker', type: 'live', description: 'FBS Real 03' },
  { server: 'FBS-Demo', broker: 'FBS', category: 'Forex Broker', type: 'demo', description: 'FBS Demo 01' },
  { server: 'FBS-Demo-2', broker: 'FBS', category: 'Forex Broker', type: 'demo', description: 'FBS Demo 02' },

  // --- FXTM / ForexTime ---
  { server: 'ForexTime.com-MT5-Live', broker: 'FXTM', category: 'Forex Broker', type: 'live', description: 'ForexTime MT5 Live' },
  { server: 'ForexTime.com-MT5-Demo', broker: 'FXTM', category: 'Forex Broker', type: 'demo', description: 'ForexTime MT5 Demo' },

  // --- RoboForex ---
  { server: 'RoboForex-Pro', broker: 'RoboForex', category: 'Forex Broker', type: 'live', description: 'RoboForex Pro Live' },
  { server: 'RoboForex-ECN', broker: 'RoboForex', category: 'Forex Broker', type: 'live', description: 'RoboForex ECN Live' },
  { server: 'RoboForex-Prime', broker: 'RoboForex', category: 'Forex Broker', type: 'live', description: 'RoboForex Prime Live' },
  { server: 'RoboForex-Demo', broker: 'RoboForex', category: 'Forex Broker', type: 'demo', description: 'RoboForex Demo' },

  // --- OANDA ---
  { server: 'OANDA-MT5-Live', broker: 'OANDA', category: 'Forex Broker', type: 'live', description: 'OANDA Live MT5' },
  { server: 'OANDA-MT5-Demo', broker: 'OANDA', category: 'Forex Broker', type: 'demo', description: 'OANDA Demo MT5' },

  // --- Forex.com ---
  { server: 'FOREX.com-Live 1', broker: 'FOREX.com', category: 'Forex Broker', type: 'live', description: 'FOREX.com Live Server 1' },
  { server: 'FOREX.com-Demo 1', broker: 'FOREX.com', category: 'Forex Broker', type: 'demo', description: 'FOREX.com Demo Server 1' },

  // --- AvaTrade ---
  { server: 'Ava-Real 1', broker: 'AvaTrade', category: 'Forex Broker', type: 'live', description: 'AvaTrade Real Server 1' },
  { server: 'Ava-Real 2', broker: 'AvaTrade', category: 'Forex Broker', type: 'live', description: 'AvaTrade Real Server 2' },
  { server: 'Ava-Demo', broker: 'AvaTrade', category: 'Forex Broker', type: 'demo', description: 'AvaTrade Demo Server' },

  // --- FXCM ---
  { server: 'FXCM-USDReal01', broker: 'FXCM', category: 'Forex Broker', type: 'live', description: 'FXCM Real Server' },
  { server: 'FXCM-USDDemo01', broker: 'FXCM', category: 'Forex Broker', type: 'demo', description: 'FXCM Demo Server' },

  // --- Deriv ---
  { server: 'Deriv-Server', broker: 'Deriv', category: 'Crypto / Multi-Asset', type: 'live', description: 'Deriv Real Server' },
  { server: 'Deriv-Server-02', broker: 'Deriv', category: 'Crypto / Multi-Asset', type: 'live', description: 'Deriv Real Server 02' },
  { server: 'Deriv-Demo', broker: 'Deriv', category: 'Crypto / Multi-Asset', type: 'demo', description: 'Deriv Demo Server' },

  // --- Additional Prop Firms ---
  { server: 'BlueGuardian-Server', broker: 'Blue Guardian', category: 'Prop Firm', type: 'live', description: 'Blue Guardian Live' },
  { server: 'BlueGuardian-Demo', broker: 'Blue Guardian', category: 'Prop Firm', type: 'demo', description: 'Blue Guardian Evaluation' },
  { server: 'FXIFY-Live', broker: 'FXIFY', category: 'Prop Firm', type: 'live', description: 'FXIFY Live Server' },
  { server: 'FXIFY-Demo', broker: 'FXIFY', category: 'Prop Firm', type: 'demo', description: 'FXIFY Evaluation Server' },
  { server: 'MyFundedFX-Server', broker: 'MyFundedFX', category: 'Prop Firm', type: 'live', description: 'MyFundedFX Live Server' },
  { server: 'MyFundedFX-Demo', broker: 'MyFundedFX', category: 'Prop Firm', type: 'demo', description: 'MyFundedFX Evaluation Server' },
  { server: 'FundedTradingPlus-Server', broker: 'Funded Trading Plus', category: 'Prop Firm', type: 'live', description: 'Funded Trading Plus Live' },
  { server: 'FundedTradingPlus-Demo', broker: 'Funded Trading Plus', category: 'Prop Firm', type: 'demo', description: 'Funded Trading Plus Evaluation' },
  { server: 'TopTierTrader-Server', broker: 'TopTier Trader', category: 'Prop Firm', type: 'live', description: 'TopTier Trader Live' },
  { server: 'TopTierTrader-Demo', broker: 'TopTier Trader', category: 'Prop Firm', type: 'demo', description: 'TopTier Trader Evaluation' },
  { server: 'Bespoke-Live', broker: 'Bespoke Funding', category: 'Prop Firm', type: 'live', description: 'Bespoke Live Server' },
  { server: 'Bespoke-Demo', broker: 'Bespoke Funding', category: 'Prop Firm', type: 'demo', description: 'Bespoke Evaluation Server' },
  { server: 'E8Markets-Server', broker: 'E8 Markets', category: 'Prop Firm', type: 'live', description: 'E8 Markets Live Server' },
  { server: 'E8Markets-Demo', broker: 'E8 Markets', category: 'Prop Firm', type: 'demo', description: 'E8 Markets Evaluation Server' },
  { server: 'Apex-Server', broker: 'Apex Trader Funding', category: 'Prop Firm', type: 'live', description: 'Apex MT5 Server' },
  { server: 'Apex-Demo', broker: 'Apex Trader Funding', category: 'Prop Firm', type: 'demo', description: 'Apex Demo Server' },

  // --- MetaQuotes Default ---
  { server: 'MetaQuotes-Demo', broker: 'MetaQuotes', category: 'Custom', type: 'demo', description: 'Official MetaTrader 5 Demo Server' }
];

export class MT5ServerRegistry {
  private static localDiscoveredServers: MT5ServerItem[] = [];
  private static lastScanTime: number = 0;

  /**
   * Scans common local directories for MT5 installed servers (.srv files and bases/ server directories)
   */
  static scanLocalInstalledServers(): MT5ServerItem[] {
    const now = Date.now();
    // Cache for 10 seconds so new terminal accounts are picked up quickly without repeated disk thrashing
    if (this.localDiscoveredServers.length > 0 && now - this.lastScanTime < 10000) {
      return this.localDiscoveredServers;
    }

    const discovered: MT5ServerItem[] = [];
    const serverSet = new Set<string>();

    const searchDirs: string[] = [];
    const basesDirs: string[] = [];

    if (process.env.APPDATA) {
      const metaQuotesDir = path.join(process.env.APPDATA, 'MetaQuotes', 'Terminal');
      if (fs.existsSync(metaQuotesDir)) {
        try {
          const terminalDirs = fs.readdirSync(metaQuotesDir);
          for (const tDir of terminalDirs) {
            const basesDir = path.join(metaQuotesDir, tDir, 'bases');
            const configDir = path.join(metaQuotesDir, tDir, 'config');
            if (fs.existsSync(basesDir)) basesDirs.push(basesDir);
            if (fs.existsSync(configDir)) searchDirs.push(configDir);
          }
        } catch {}
      }
    }

    // Program Files directories
    const progFiles = [process.env['ProgramFiles'], process.env['ProgramFiles(x86)'], 'C:\\Program Files', 'C:\\Program Files (x86)'].filter(Boolean) as string[];
    for (const pf of progFiles) {
      if (fs.existsSync(pf)) {
        try {
          const subdirs = fs.readdirSync(pf);
          for (const sub of subdirs) {
            if (sub.toLowerCase().includes('metatrader') || sub.toLowerCase().includes('mt5')) {
              const basesDir = path.join(pf, sub, 'bases');
              const configDir = path.join(pf, sub, 'config');
              if (fs.existsSync(basesDir)) basesDirs.push(basesDir);
              if (fs.existsSync(configDir)) searchDirs.push(configDir);
            }
          }
        } catch {}
      }
    }

    const systemDirs = new Set(['custom', 'default', 'signals', 'temp', 'deleted', 'community', 'mql5', 'logs', 'tester', 'certificates', 'profiles', 'symbolsets', 'templates']);

    // 1. Scan bases/ subdirectories (where MT5 stores server directories e.g. bases/BlueberryMarketsSVG-Live)
    for (const bDir of basesDirs) {
      try {
        const entries = fs.readdirSync(bDir, { withFileTypes: true });
        for (const entry of entries) {
          if (entry.isDirectory() && !systemDirs.has(entry.name.toLowerCase())) {
            const serverName = entry.name.trim();
            const lower = serverName.toLowerCase();
            if (serverName && !serverSet.has(lower)) {
              serverSet.add(lower);

              let inferredBroker = 'Local MT5 Broker';
              let inferredCategory: 'Prop Firm' | 'Forex Broker' | 'Crypto / Multi-Asset' | 'Custom' = 'Forex Broker';

              if (lower.includes('blueberry')) {
                inferredBroker = 'Blueberry Markets';
              } else if (lower.includes('ftmo')) {
                inferredBroker = 'FTMO';
                inferredCategory = 'Prop Firm';
              } else if (lower.includes('fundingpips')) {
                inferredBroker = 'Funding Pips';
                inferredCategory = 'Prop Firm';
              } else if (lower.includes('icmarkets')) {
                inferredBroker = 'IC Markets';
              } else if (lower.includes('exness')) {
                inferredBroker = 'Exness';
              } else if (lower.includes('deriv')) {
                inferredBroker = 'Deriv';
                inferredCategory = 'Crypto / Multi-Asset';
              } else {
                inferredBroker = serverName.split('-')[0] || 'Local MT5 Broker';
              }

              discovered.push({
                server: serverName,
                broker: inferredBroker,
                category: inferredCategory,
                type: lower.includes('demo') || lower.includes('trial') ? 'demo' : 'live',
                description: `Installed locally in MT5 (${serverName})`
              });
            }
          }
        }
      } catch {}
    }

    // 2. Scan for .srv files in config / installation directories
    for (const dir of searchDirs) {
      try {
        const files = fs.readdirSync(dir);
        for (const file of files) {
          if (file.endsWith('.srv')) {
            const serverName = file.replace(/\.srv$/i, '').trim();
            const lower = serverName.toLowerCase();
            if (serverName && !serverSet.has(lower)) {
              serverSet.add(lower);
              discovered.push({
                server: serverName,
                broker: serverName.includes('Blueberry') ? 'Blueberry Markets' : 'Local MT5 Terminal',
                category: 'Forex Broker',
                type: lower.includes('demo') || lower.includes('trial') ? 'demo' : 'live',
                description: `Installed locally in ${path.basename(dir)}`
              });
            }
          }
        }
      } catch {}
    }

    this.localDiscoveredServers = discovered;
    this.lastScanTime = now;
    return discovered;
  }

  /**
   * Search servers by query (filters across server name, broker, description, and category)
   */
  static searchServers(query: string = ''): MT5ServerItem[] {
    const local = this.scanLocalInstalledServers();
    const all = [...local, ...POPULAR_MT5_SERVERS];

    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) {
      const seen = new Set<string>();
      return all.filter((s) => {
        const key = `${s.server.toLowerCase()}::${s.broker.toLowerCase()}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    const seen = new Set<string>();
    const matched: MT5ServerItem[] = [];

    // 1. Exact matches first
    for (const s of all) {
      const key = `${s.server.toLowerCase()}::${s.broker.toLowerCase()}`;
      if (s.server.toLowerCase() === cleanQuery && !seen.has(key)) {
        seen.add(key);
        matched.push(s);
      }
    }

    // 2. Server name prefix matches
    for (const s of all) {
      const key = `${s.server.toLowerCase()}::${s.broker.toLowerCase()}`;
      if (s.server.toLowerCase().startsWith(cleanQuery) && !seen.has(key)) {
        seen.add(key);
        matched.push(s);
      }
    }

    // 3. Server name / Broker / Description / Category substring matches
    for (const s of all) {
      const key = `${s.server.toLowerCase()}::${s.broker.toLowerCase()}`;
      const brokerKey = s.broker.toLowerCase();
      const descKey = (s.description || '').toLowerCase();
      const catKey = s.category.toLowerCase();
      if (
        (s.server.toLowerCase().includes(cleanQuery) ||
          brokerKey.includes(cleanQuery) ||
          descKey.includes(cleanQuery) ||
          catKey.includes(cleanQuery)) &&
        !seen.has(key)
      ) {
        seen.add(key);
        matched.push(s);
      }
    }

    return matched;
  }
}
