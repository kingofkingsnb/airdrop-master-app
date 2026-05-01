export enum Network {
  TON = 'TON',
  SOLANA = 'Solana',
  ETH = 'Ethereum',
  BASE = 'Base',
  ARBITRUM = 'Arbitrum',
  OPTIMISM = 'Optimism',
  BERACHAIN = 'Berachain',
  MONAD = 'Monad',
  DEPIN = 'DePIN-Net',
  OTHER = 'Other',
}

export enum Category {
  FREE = 'Free (Mining/Tap)',
  INVEST = 'Investment (Staking)',
  TESTNET = 'Testnet (No Cost)',
  NODE = 'Node Running',
  SOCIAL = 'Social / Quests',
  DEPIN = 'DePIN',
  POINTS = 'Points System',
  TMA = 'Telegram Mini-App',
}

export interface Task {
  id: string;
  title: string;
  reward?: string;
  isCompleted: boolean;
  type: 'daily' | 'once';
}

export interface Airdrop {
  id: string;
  name: string;
  network: Network;
  category: Category;
  description: string;
  potentialValue: string; // e.g. "Medium", "High", "$500+"
  bullMarketPotential?: string; // Estimated value in a bull market
  status: 'Live' | 'Upcoming' | 'Ended';
  guide: string; // Markdown content
  requiredInvest?: string; // e.g. "$0" or "0.1 SOL"
  phases?: string[]; // e.g. ["Phase 1: Mining", "Phase 2: TGE"]
  multiplierStrategy?: string; // Steps to increase allocation
  commonMistakes?: string[]; // Things to avoid
  link?: string;
  botLink?: string;
  websiteLink?: string;
  dailyTasks?: Task[];
  isTrending?: boolean;
  activeFarmers?: number;
  tags?: string[];
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  image?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AnalysisResult {
  score: number; // 0-100
  estimatedTokens: string;
  estimatedUSD: string;
  bullPriceUSD: string;
  researchNote: string;
  actionItems: string[];
  scenarios?: {
    worst: { tokens: string; price: string; totalUSD: string; totalINR: string };
    average: { tokens: string; price: string; totalUSD: string; totalINR: string };
    bull: { tokens: string; price: string; totalUSD: string; totalINR: string };
    millionaire: { tokens: string; price: string; totalUSD: string; totalINR: string };
    billionaire: { tokens: string; price: string; totalUSD: string; totalINR: string };
  };
  extractedPoints?: string;
  extractedRank?: string;
  previousPoints?: string;
  lastUpdated?: string;
}
