// Roulette Prediction Engine v4.0 - Types
// Upgraded with: Cross-Dimension Analysis, Bayesian Probability,
// Smart Wait System, Momentum Detection, Column Tracking

export type Dozen = 0 | 1 | 2 | 3; // 0=zero, 1=1st(1-12), 2=2nd(13-24), 3=3rd(25-36)
export type Column = 0 | 1 | 2 | 3; // 0=zero, 1=1st col, 2=2nd col, 3=3rd col

export type PatternType = 
  | 'beem' | 'new' | 'i' | 'j' | 'k' | 'll' | 'm' 
  | 'n' | 'o' | 'p' | 'q' | 'r' | 's' 
  | 'wait' | 'hot-streak' | 'cold-streak' | 'ai-learned'
  | 'gap-last' | 'gap-secondary' | 'recurring-override' | 'critical-recovery' | 'critical-gap'
  | 'bayesian' | 'momentum-hot' | 'momentum-cold' | 'cross-validated'
  | 'column-aligned' | 'smart-wait' | 'decay-boosted' | 'wilson-verified';

export interface Prediction {
  dozens: number[];
  label: string;
  patternType: PatternType;
  confidence: number; // 0-1
  calibrateConfidence?: number; // Wilson-calibrated lower bound
  shouldWait?: boolean; // Smart Wait: true = don't bet
  waitReason?: string; // Why we're waiting
  sources?: string[]; // What systems contributed
}

export interface SystemPrediction {
  system1: Prediction;
  system2: Prediction;
  system3: Prediction;
  combined: Prediction;
  patternKey: string;
  patternType: PatternType;
  // v4.0 new fields
  smartWait: boolean;
  waitReason: string;
  bayesianScore?: Record<number, number>;
  momentumData?: MomentumData;
  columnAlignment?: number; // 0-1 how well columns agree
  wilsonLowerBound?: number;
}

export interface SpinRecord {
  number: number;
  dozen: Dozen;
  column: Column;
  timestamp: number;
}

export interface HistoryEntry {
  uniqueId: number;
  result: string;
  triggerNumber: number;
  totalNumber: number;
  isWin: boolean;
  isWait: boolean; // v4: was this a skip?
  explanation: string;
  system1Result: string;
  system2Result: string;
  system3Result: string;
  combinedResult: string;
  patternType: PatternType;
  // v4 new fields
  confidence: number;
  wilsonBound: number;
  sources: string[];
  bayesianPosterior?: Record<number, number>;
}

export interface PatternMemoryEntry {
  patternKey: string;
  predictedDozens: number[];
  hitCount: number;
  missCount: number;
  weight: number;
  lastSeen: number;
  createdAt: number; // v4: for decay calculation
  recentHits: number; // v4: last 5 results
  totalWeight: number; // v4: decay-adjusted total weight
}

export interface MarkovNode {
  transitions: Record<string, number>;
  totalTransitions: number;
  lastUpdated: number; // v4: for decay
}

// v4.0 NEW TYPES

export interface MomentumData {
  shortTerm: Record<number, number>; // last 5 spins rate
  mediumTerm: Record<number, number>; // last 15 spins rate
  trend: Record<number, number>; // short - medium (positive = heating up)
  hotDozen?: number;
  coldDozen?: number;
  trendStrength: number; // -1 to 1
  trendDirection: 'heating' | 'cooling' | 'stable';
}

export interface ColumnSequence {
  columns: Column[];
  markovChain: Map<string, MarkovNode>;
  lastPrediction?: Column[];
}

export interface BayesianResult {
  posterior: Record<number, number>; // P(dozen | evidence)
  prior: Record<number, number>;
  likelihood: Record<number, number>;
  evidenceStrength: number; // 0-1, how strong the evidence is
  isSignificant: boolean; // posterior differs significantly from uniform
}

export interface SmartWaitResult {
  shouldWait: boolean;
  reason: string;
  confidenceThreshold: number;
  actualConfidence: number;
  wilsonLowerBound: number;
  randomnessScore: number; // chi-squared based 0-1
}

export interface WilsonInterval {
  lower: number;
  upper: number;
  center: number;
  sampleSize: number;
}

// ============================================================
// CONSTANTS
// ============================================================

export const DOZEN_RANGES = {
  0: [0, 0],
  1: [1, 12],
  2: [13, 24],
  3: [25, 36],
} as const;

export const COLUMN_NUMBERS = {
  1: [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34],
  2: [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35],
  3: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36],
} as const;

export const DOZEN_LABELS: Record<number, string> = {
  0: 'Zero',
  1: '1st Dozen (1-12)',
  2: '2nd Dozen (13-24)',
  3: '3rd Dozen (25-36)',
};

export const COLUMN_LABELS: Record<number, string> = {
  0: 'Zero',
  1: '1st Column (1,4,7...)',
  2: '2nd Column (2,5,8...)',
  3: '3rd Column (3,6,9...)',
};

export const DOZEN_COLORS: Record<number, string> = {
  0: 'bg-gray-500',
  1: 'bg-emerald-500',
  2: 'bg-amber-500',
  3: 'bg-rose-500',
};

export const DOZEN_BG_COLORS: Record<number, string> = {
  0: 'bg-gray-100 text-gray-800',
  1: 'bg-emerald-100 text-emerald-800',
  2: 'bg-amber-100 text-amber-800',
  3: 'bg-rose-100 text-rose-800',
};

export const COLUMN_COLORS: Record<number, string> = {
  0: 'bg-gray-500',
  1: 'bg-sky-500',
  2: 'bg-violet-500',
  3: 'bg-orange-500',
};

export const COLUMN_BG_COLORS: Record<number, string> = {
  0: 'bg-gray-100 text-gray-800',
  1: 'bg-sky-100 text-sky-800',
  2: 'bg-violet-100 text-violet-800',
  3: 'bg-orange-100 text-orange-800',
};

// Red numbers on roulette wheel
export const RED_NUMBERS = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
export const BLACK_NUMBERS = [2,4,6,8,10,11,13,15,17,20,22,24,26,28,29,31,33,35];

// ============================================================
// UTILITY FUNCTIONS
// ============================================================

export function getDozen(num: number): Dozen {
  if (num === 0) return 0;
  if (num >= 1 && num <= 12) return 1;
  if (num >= 13 && num <= 24) return 2;
  if (num >= 25 && num <= 36) return 3;
  return 0;
}

export function getColumn(num: number): Column {
  if (num === 0) return 0;
  if (num % 3 === 1) return 1;
  if (num % 3 === 2) return 2;
  return 3;
}

export function isRed(num: number): boolean {
  return RED_NUMBERS.includes(num);
}

export function isBlack(num: number): boolean {
  return BLACK_NUMBERS.includes(num);
}

export function isEven(num: number): boolean {
  return num !== 0 && num % 2 === 0;
}

export function isOdd(num: number): boolean {
  return num % 2 === 1;
}

export function getDozenLabel(dozen: number): string {
  return DOZEN_LABELS[dozen] || 'Unknown';
}

export function getColumnLabel(col: number): string {
  return COLUMN_LABELS[col] || 'Unknown';
}

export function formatPrediction(dozens: number[]): string {
  const labels: Record<number, string> = { 1: '1st', 2: '2nd', 3: '3rd' };
  return dozens.map(d => labels[d]).join(' & ');
}

// v4.0: Wilson Score Interval - statistically accurate confidence
export function wilsonScoreInterval(successes: number, total: number, z: number = 1.96): WilsonInterval {
  if (total === 0) return { lower: 0, upper: 0, center: 0, sampleSize: 0 };
  
  const p = successes / total;
  const denom = 1 + (z * z) / total;
  const center = (p + (z * z) / (2 * total)) / denom;
  const spread = (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * total)) / total)) / denom;
  
  return {
    lower: Math.max(0, center - spread),
    upper: Math.min(1, center + spread),
    center,
    sampleSize: total,
  };
}

// Binary category helpers
// Returns: 0 = zero (skip), 1 = first option, 2 = second option
export function getHighLow(num: number): 0 | 1 | 2 {
  if (num === 0) return 0;
  if (num >= 1 && num <= 18) return 1; // Low
  return 2; // High (19-36)
}

export function getOddEven(num: number): 0 | 1 | 2 {
  if (num === 0) return 0;
  if (num % 2 === 0) return 1; // Even
  return 2; // Odd
}

export function getRedBlack(num: number): 0 | 1 | 2 {
  if (num === 0) return 0;
  if (RED_NUMBERS.includes(num)) return 2; // Red
  return 1; // Black
}

export const BINARY_LABELS: Record<string, Record<number, string>> = {
  highlow: { 0: 'Zero', 1: 'Low (1-18)', 2: 'High (19-36)' },
  oddeven: { 0: 'Zero', 1: 'Even', 2: 'Odd' },
  redblack: { 0: 'Zero', 1: 'Black', 2: 'Red' },
};

export const BINARY_COLORS: Record<string, Record<number, string>> = {
  highlow: { 0: 'bg-gray-100 text-gray-800', 1: 'bg-sky-100 text-sky-800', 2: 'bg-rose-100 text-rose-800' },
  oddeven: { 0: 'bg-gray-100 text-gray-800', 1: 'bg-violet-100 text-violet-800', 2: 'bg-amber-100 text-amber-800' },
  redblack: { 0: 'bg-gray-100 text-gray-800', 1: 'bg-zinc-800 text-white', 2: 'bg-red-600 text-white' },
};

export const BINARY_BADGE_COLORS: Record<string, Record<number, string>> = {
  highlow: { 0: 'bg-gray-500 text-white', 1: 'bg-sky-500 text-white', 2: 'bg-rose-500 text-white' },
  oddeven: { 0: 'bg-gray-500 text-white', 1: 'bg-violet-500 text-white', 2: 'bg-amber-500 text-white' },
  redblack: { 0: 'bg-gray-500 text-white', 1: 'bg-zinc-700 text-white', 2: 'bg-red-600 text-white' },
};

// v4.0: Chi-squared randomness test
export function chiSquaredRandomnessTest(values: number[], expected?: number[]): number {
  if (values.length < 10) return 1.0; // Not enough data, assume random
  
  const counts: Record<number, number> = {};
  for (const v of values) {
    counts[v] = (counts[v] || 0) + 1;
  }
  
  const categories = Object.keys(counts).map(Number).sort();
  const n = values.length;
  const k = categories.length;
  const expectedCount = n / k;
  
  let chiSq = 0;
  for (const cat of categories) {
    const observed = counts[cat] || 0;
    const exp = expected ? expected[cat] || expectedCount : expectedCount;
    if (exp > 0) {
      chiSq += Math.pow(observed - exp, 2) / exp;
    }
  }
  
  // Normalize: lower chiSq = more random (uniform), higher = less random
  const normalized = 1 - Math.exp(-chiSq / 4);
  return Math.min(1, Math.max(0, normalized));
}
