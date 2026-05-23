// ╔══════════════════════════════════════════════════════════════╗
// ║  ROULETTE AI PREDICTION ENGINE v4.0                        ║
// ║  "Danger Dozen System" - Original Clone Version            ║
// ║                                                            ║
// ║  FEATURES:                                                 ║
// ║  • Bayesian Probability System                             ║
// ║  • Cross-Dimension Column Analysis                         ║
// ║  • 3rd Order Markov Chain                                  ║
// ║  • Momentum & Trend Detection                             ║
// ║  • Exponential Pattern Decay                               ║
// ║  • Statistical Confidence Calibration                     ║
// ║  • Improved Multi-Level Recovery                          ║
// ║  • Smart Wait: DISABLED (removed per user request)         ║
// ╚══════════════════════════════════════════════════════════════╝

import { 
  Dozen, Column, Prediction, SystemPrediction, PatternType, 
  SpinRecord, PatternMemoryEntry, MarkovNode,
  MomentumData, BayesianResult, WilsonInterval,
  getDozen, getColumn, formatPrediction, 
  wilsonScoreInterval
} from './types';

// ============================================================
// HISTORY ENTRY TYPE v4.0
// ============================================================
export interface HistoryEntry {
  uniqueId: number;
  result: string;
  triggerNumber: number;
  totalNumber: number;
  isWin: boolean;
  isWait: boolean;
  explanation: string;
  system1Result: string;
  system2Result: string;
  system3Result: string;
  combinedResult: string;
  patternType: PatternType;
  confidence: number;
  wilsonBound: number;
  sources: string[];
}

// ============================================================
// DANGER DOZEN PREDICTION TABLES (from PHP source code)
// ============================================================

const BEEM_SYSTEM1: Record<string, number[]> = {
  '1-2-3': [1, 3], '2-3-1': [1, 2], '3-1-2': [2, 3],
  '1-3-2': [1, 2], '2-1-3': [2, 3], '3-2-1': [1, 3],
};
const BEEM_SYSTEM2: Record<string, number[]> = {
  '1-2-3': [2, 3], '2-3-1': [1, 3], '3-1-2': [1, 2],
  '1-3-2': [2, 3], '2-1-3': [1, 3], '3-2-1': [1, 2],
};
const BEEM_SYSTEM3: Record<string, number[]> = {
  '1-2-3': [2, 3], '2-3-1': [1, 3], '3-1-2': [1, 2],
  '1-3-2': [1, 3], '2-1-3': [1, 2], '3-2-1': [2, 3],
};

const TWO_DOZEN_SYSTEM1: Record<string, number[]> = {
  '1-2': [1, 2], '2-3': [1, 3], '1-3': [1, 2],
  '3-2': [1, 3], '3-1': [1, 2], '2-1': [1, 2],
};
const TWO_DOZEN_SYSTEM2: Record<string, number[]> = {
  '1-2': [2, 3], '2-3': [1, 3], '1-3': [1, 2],
  '3-2': [1, 3], '3-1': [1, 2], '2-1': [2, 3],
};
const TWO_DOZEN_SYSTEM3: Record<string, number[]> = {
  '1-2': [1, 3], '2-3': [1, 2], '1-3': [2, 3],
  '3-2': [1, 2], '3-1': [2, 3], '2-1': [1, 3],
};

const SAME_DOZEN_SYSTEM1: Record<string, number[]> = {
  '1-1': [1, 2], '2-2': [2, 3], '3-3': [2, 3],
};
const SAME_DOZEN_SYSTEM2: Record<string, number[]> = {
  '1-1': [2, 3], '2-2': [1, 3], '3-3': [1, 3],
};
const SAME_DOZEN_SYSTEM3: Record<string, number[]> = {
  '1-1': [1, 3], '2-2': [1, 2], '3-3': [1, 2],
};

const DEEP4_SYSTEM: Record<string, number[]> = {
  '1-1-1-2': [1, 2], '1-1-1-3': [1, 3],
  '2-2-2-1': [2, 3], '2-2-2-3': [2, 3],
  '3-3-3-1': [1, 3], '3-3-3-2': [2, 3],
  '1-2-1-2': [1, 3], '2-1-2-1': [2, 3],
  '1-3-1-3': [1, 2], '3-1-3-1': [2, 3],
  '2-3-2-3': [1, 2], '3-2-3-2': [1, 3],
  '1-2-3-1': [1, 2], '1-3-2-1': [1, 3],
  '2-1-3-2': [2, 3], '2-3-1-2': [1, 2],
  '3-1-2-3': [1, 3], '3-2-1-3': [2, 3],
};

const DEEP5_SYSTEM: Record<string, number[]> = {
  '1-1-1-1-2': [1, 2], '1-1-1-1-3': [1, 3],
  '2-2-2-2-1': [1, 2], '2-2-2-2-3': [2, 3],
  '3-3-3-3-1': [1, 3], '3-3-3-3-2': [2, 3],
  '1-2-3-1-2': [1, 2], '2-3-1-2-3': [2, 3], '3-1-2-3-1': [1, 3],
  '3-2-1-3-2': [2, 3], '2-1-3-2-1': [1, 2], '1-3-2-1-3': [1, 3],
  '1-1-2-2-3': [1, 3], '2-2-3-3-1': [2, 3], '3-3-1-1-2': [1, 2],
};

// ============================================================
// CONFIGURATION
// ============================================================
const CONFIG = {
  MIN_PREDICTIONS_BEFORE_TRUST: 8,
  PATTERN_DECAY_RATE: 0.04,
  RECENT_WINDOW: 5,
  MARKOV1_MIN: 3,
  MARKOV2_MIN: 2,
  MARKOV3_MIN: 3,
  BAYESIAN_PRIOR_STRENGTH: 0.3,
  BAYESIAN_SIGNIFICANCE_THRESHOLD: 0.12,
  MOMENTUM_SHORT_WINDOW: 5,
  MOMENTUM_MEDIUM_WINDOW: 15,
  MOMENTUM_BOOST: 0.35,
  COLUMN_AGREEMENT_BONUS: 0.25,
  RECOVERY_LEVEL1_MISSES: 2,
  RECOVERY_LEVEL2_MISSES: 3,
  RECOVERY_LEVEL3_MISSES: 5,
  RECOVERY_LEVEL4_MISSES: 7,
  SYSTEM_WEIGHT_MIN: 0.2,
  SYSTEM_WEIGHT_MAX: 3.5,
};

// ============================================================
// ENHANCED PATTERN LEARNER v4.0
// ============================================================
class PatternLearner {
  private patternMemory: Map<string, PatternMemoryEntry> = new Map();
  private markovChain1: Map<string, MarkovNode> = new Map();
  private markovChain2: Map<string, MarkovNode> = new Map();
  private markovChain3: Map<string, MarkovNode> = new Map();
  private recentPatterns: string[] = [];
  private recentResults: { patternKey: string; predicted: number[]; actual: Dozen; hit: boolean; timestamp: number }[] = [];
  private maxMemorySize = 3000;
  private consecutiveMisses = 0;
  private missedDozenHistory: number[] = [];
  private now = Date.now();

  learn(patternKey: string, predictedDozens: number[], actualDozen: Dozen): void {
    this.now = Date.now();
    const hit = predictedDozens.length === 0 ? false : predictedDozens.includes(actualDozen);

    if (predictedDozens.length > 0) {
      if (hit) {
        this.consecutiveMisses = 0;
      } else {
        this.consecutiveMisses++;
        if (actualDozen > 0) {
          this.missedDozenHistory.push(actualDozen);
          if (this.missedDozenHistory.length > 30) this.missedDozenHistory.shift();
        }
      }
    }

    this.recentResults.push({ patternKey, predicted: predictedDozens, actual: actualDozen, hit, timestamp: this.now });
    if (this.recentResults.length > 150) this.recentResults.shift();

    const memoryKey = `${patternKey}->${predictedDozens.join(',')}`;
    const entry = this.patternMemory.get(memoryKey);
    
    if (entry) {
      if (hit) {
        entry.hitCount++;
        entry.recentHits = Math.min(5, (entry.recentHits || 0) + 1);
        entry.weight = Math.min(entry.weight * 1.10, 3.5);
      } else {
        entry.missCount++;
        entry.recentHits = Math.max(0, (entry.recentHits || 0) - 1);
        entry.weight = Math.max(entry.weight * 0.85, 0.03);
      }
      entry.lastSeen = this.now;
      entry.totalWeight = this.calculateDecayedWeight(entry);
    } else {
      this.patternMemory.set(memoryKey, {
        patternKey,
        predictedDozens,
        hitCount: hit ? 1 : 0,
        missCount: hit ? 0 : 1,
        weight: hit ? 1.3 : 0.7,
        lastSeen: this.now,
        createdAt: this.now,
        recentHits: hit ? 1 : 0,
        totalWeight: 1.0,
      });
    }

    this.updateMarkovChain(this.markovChain1, patternKey, actualDozen);
    
    if (this.recentPatterns.length >= 2) {
      const key2 = `${this.recentPatterns[this.recentPatterns.length - 1]}|${patternKey}`;
      this.updateMarkovChain(this.markovChain2, key2, actualDozen);
    }
    
    if (this.recentPatterns.length >= 3) {
      const key3 = `${this.recentPatterns[this.recentPatterns.length - 2]}|${this.recentPatterns[this.recentPatterns.length - 1]}|${patternKey}`;
      this.updateMarkovChain(this.markovChain3, key3, actualDozen);
    }

    this.recentPatterns.push(patternKey);
    if (this.recentPatterns.length > 200) this.recentPatterns.shift();

    if (this.patternMemory.size > this.maxMemorySize) {
      this.prunePatterns();
    }
  }

  private calculateDecayedWeight(entry: PatternMemoryEntry): number {
    const age = (this.now - entry.createdAt) / 1000;
    const timeDecay = Math.exp(-CONFIG.PATTERN_DECAY_RATE * age);
    const recentBoost = (entry.recentHits || 0) / 5;
    const total = entry.hitCount + entry.missCount;
    const accuracy = total > 0 ? entry.hitCount / total : 0.5;
    return entry.weight * timeDecay * (0.6 + 0.4 * recentBoost) * (0.5 + 0.5 * accuracy);
  }

  private updateMarkovChain(chain: Map<string, MarkovNode>, state: string, nextState: Dozen): void {
    const node = chain.get(state);
    const nextKey = String(nextState);
    if (node) {
      node.transitions[nextKey] = (node.transitions[nextKey] || 0) + 1;
      node.totalTransitions++;
      node.lastUpdated = Date.now();
    } else {
      chain.set(state, {
        transitions: { [nextKey]: 1 },
        totalTransitions: 1,
        lastUpdated: Date.now(),
      });
    }
  }

  getMarkovPrediction(patternKey: string): { dozens: number[]; confidence: number; order: number } | null {
    if (this.recentPatterns.length >= 3) {
      const key3 = `${this.recentPatterns[this.recentPatterns.length - 2]}|${this.recentPatterns[this.recentPatterns.length - 1]}|${patternKey}`;
      const pred3 = this.getMarkovFromChain(this.markovChain3, key3, CONFIG.MARKOV3_MIN);
      if (pred3 && pred3.confidence > 0.60) return { ...pred3, order: 3 };
    }
    if (this.recentPatterns.length >= 2) {
      const key2 = `${this.recentPatterns[this.recentPatterns.length - 1]}|${patternKey}`;
      const pred2 = this.getMarkovFromChain(this.markovChain2, key2, CONFIG.MARKOV2_MIN);
      if (pred2 && pred2.confidence > 0.52) return { ...pred2, order: 2 };
    }
    return this.getMarkovFromChain(this.markovChain1, patternKey, CONFIG.MARKOV1_MIN);
  }
  
  getDeepMarkovPrediction(patternKey4: string, patternKey5: string): { dozens: number[]; confidence: number; order: number } | null {
    for (const [key, minT] of [[patternKey4, 4], [patternKey5, 5]] as [string, number][]) {
      if (key) {
        const pred = this.getMarkovFromChain(this.markovChain1, key, minT);
        if (pred && pred.confidence > 0.55) return { ...pred, order: 1 };
      }
    }
    return null;
  }
  
  private getMarkovFromChain(
    chain: Map<string, MarkovNode>, state: string, minTransitions: number
  ): { dozens: number[]; confidence: number } | null {
    const node = chain.get(state);
    if (!node || node.totalTransitions < minTransitions) return null;
    const probs: Record<number, number> = {};
    for (const [nextDozen, count] of Object.entries(node.transitions)) {
      probs[Number(nextDozen)] = count / node.totalTransitions;
    }
    const sortedDozens = Object.entries(probs)
      .filter(([d]) => Number(d) !== 0)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 2)
      .map(([d]) => Number(d));
    if (sortedDozens.length < 2) return null;
    const combinedProb = sortedDozens.reduce((sum, d) => sum + (probs[d] || 0), 0);
    return { dozens: sortedDozens, confidence: Math.min(combinedProb, 0.98) };
  }

  getPatternWeight(patternKey: string, predictedDozens: number[]): number {
    const memoryKey = `${patternKey}->${predictedDozens.join(',')}`;
    const entry = this.patternMemory.get(memoryKey);
    if (!entry) return 1.0;
    const total = entry.hitCount + entry.missCount;
    if (total < 3) return 1.0;
    return entry.totalWeight || entry.weight;
  }

  getConsecutiveMisses(): number { return this.consecutiveMisses; }

  getRecurringMissDozen(): number | null {
    if (this.missedDozenHistory.length < 2) return null;
    const last7 = this.missedDozenHistory.slice(-7);
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    for (const d of last7) if (d >= 1 && d <= 3) counts[d]++;
    for (const [d, c] of Object.entries(counts)) {
      if (c >= 3) return Number(d);
    }
    return null;
  }

  getWilsonAccuracy(patternKey: string): WilsonInterval | null {
    const recent = this.recentResults.slice(-30);
    let hits = 0, total = 0;
    for (const r of recent) {
      if (r.patternKey === patternKey) {
        total++;
        if (r.hit) hits++;
      }
    }
    if (total < CONFIG.MIN_PREDICTIONS_BEFORE_TRUST) return null;
    return wilsonScoreInterval(hits, total);
  }

  getBestPredictionForPattern(patternKey: string): number[] | null {
    const candidates: { dozens: number[]; score: number }[] = [];
    const now = Date.now();
    for (const [key, entry] of this.patternMemory.entries()) {
      if (key.startsWith(patternKey + '->')) {
        const total = entry.hitCount + entry.missCount;
        if (total >= 3) {
          const accuracy = entry.hitCount / total;
          const age = (now - entry.lastSeen) / 1000;
          const recency = Math.exp(-CONFIG.PATTERN_DECAY_RATE * age * 0.5);
          candidates.push({
            dozens: entry.predictedDozens,
            score: accuracy * (entry.totalWeight || entry.weight) * Math.log(total + 1) * recency,
          });
        }
      }
    }
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0].dozens;
  }

  detectStreak(): { type: 'hot' | 'cold' | 'none'; length: number; hotDozen?: number } {
    if (this.recentPatterns.length < 5) return { type: 'none', length: 0 };
    const lastDozens = this.recentPatterns.slice(-10);
    let streakDozen: number | null = null;
    let streakLength = 0;
    for (let i = lastDozens.length - 1; i >= 0; i--) {
      const dozen = this.extractDozenFromPattern(lastDozens[i]);
      if (dozen === null) break;
      if (streakDozen === null) { streakDozen = dozen; streakLength = 1; }
      else if (dozen === streakDozen) streakLength++;
      else break;
    }
    if (streakLength >= 3) return { type: 'hot', length: streakLength, hotDozen: streakDozen ?? undefined };
    if (this.recentPatterns.length >= 6) {
      const last6 = this.recentPatterns.slice(-6);
      const dozens = last6.map(p => this.extractDozenFromPattern(p));
      const uniqueDozens = new Set(dozens.filter(d => d !== null));
      if (uniqueDozens.size >= 3) return { type: 'cold', length: 6 };
    }
    return { type: 'none', length: 0 };
  }

  getOverallWilsonAccuracy(): WilsonInterval {
    let hits = 0, total = 0;
    for (const r of this.recentResults) {
      if (r.predicted.length > 0) {
        total++;
        if (r.hit) hits++;
      }
    }
    return wilsonScoreInterval(hits, total);
  }

  private extractDozenFromPattern(pattern: string): number | null {
    const parts = pattern.split('-');
    if (parts.length > 0) {
      const d = parseInt(parts[parts.length - 1]);
      return isNaN(d) ? null : d;
    }
    return null;
  }

  private prunePatterns(): void {
    const entries = Array.from(this.patternMemory.entries());
    entries.sort((a, b) => a[1].lastSeen - b[1].lastSeen);
    const toRemove = Math.floor(entries.length * 0.25);
    for (let i = 0; i < toRemove; i++) this.patternMemory.delete(entries[i][0]);
  }

  getPatternMemories(): PatternMemoryEntry[] {
    return Array.from(this.patternMemory.values());
  }
}

// ============================================================
// COLUMN ANALYZER v4.0
// ============================================================
class ColumnAnalyzer {
  private columnHistory: Column[] = [];
  private columnMarkov: Map<string, MarkovNode> = new Map();
  private columnPatternMemory: Map<string, { predicted: Column[]; hits: number; misses: number }> = new Map();

  addSpin(column: Column): void {
    this.columnHistory.push(column);
    if (this.columnHistory.length > 100) this.columnHistory.shift();
    if (this.columnHistory.length >= 2) {
      const prevCol = this.columnHistory[this.columnHistory.length - 2];
      if (prevCol > 0 && column > 0) {
        const key = String(prevCol);
        const node = this.columnMarkov.get(key);
        if (node) {
          node.transitions[String(column)] = (node.transitions[String(column)] || 0) + 1;
          node.totalTransitions++;
        } else {
          this.columnMarkov.set(key, {
            transitions: { [String(column)]: 1 },
            totalTransitions: 1,
            lastUpdated: Date.now(),
          });
        }
      }
    }
  }

  getColumnPrediction(): { columns: Column[]; confidence: number } | null {
    if (this.columnHistory.length < 3) return null;
    const lastCol = this.columnHistory[this.columnHistory.length - 1];
    if (lastCol <= 0) return null;
    const node = this.columnMarkov.get(String(lastCol));
    if (!node || node.totalTransitions < 4) return null;
    const probs: Record<number, number> = {};
    for (const [col, count] of Object.entries(node.transitions)) {
      probs[Number(col)] = count / node.totalTransitions;
    }
    const sorted = Object.entries(probs)
      .filter(([c]) => Number(c) > 0)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 2)
      .map(([c]) => Number(c) as Column);
    if (sorted.length < 2) return null;
    const combinedProb = sorted.reduce((sum, c) => sum + (probs[c] || 0), 0);
    return { columns: sorted, confidence: Math.min(combinedProb, 0.95) };
  }

  getColumnDozenOverlap(predictedDozens: number[]): { overlap: number; bonus: number } {
    const colPred = this.getColumnPrediction();
    if (!colPred || colPred.confidence < 0.5) return { overlap: 0, bonus: 0 };
    const recentPairs = this.getRecentDozenColumnCorrelation();
    let overlap = 0;
    for (const d of predictedDozens) {
      for (const c of colPred.columns) {
        if (recentPairs[`${d}-${c}`]) overlap += recentPairs[`${d}-${c}`];
      }
    }
    const maxOverlap = predictedDozens.length * colPred.columns.length;
    const normalizedOverlap = maxOverlap > 0 ? overlap / maxOverlap : 0;
    return {
      overlap: normalizedOverlap,
      bonus: normalizedOverlap * CONFIG.COLUMN_AGREEMENT_BONUS * colPred.confidence,
    };
  }

  private getRecentDozenColumnCorrelation(): Record<string, number> {
    const correlation: Record<string, number> = {};
    return correlation;
  }

  getColumnDistribution(): Record<number, number> {
    const dist: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    for (const c of this.columnHistory) dist[c] = (dist[c] || 0) + 1;
    return dist;
  }
}

// ============================================================
// BAYESIAN PREDICTOR v4.0
// ============================================================
class BayesianPredictor {
  predict(
    dozenDist: Record<number, number>,
    totalSpins: number,
    patternConfidence: Record<number, number>,
    gapScores: Record<number, number>,
    momentumData: MomentumData
  ): BayesianResult {
    const total = totalSpins || 1;
    const prior: Record<number, number> = {};
    for (const d of [1, 2, 3]) {
      const observed = (dozenDist[d] || 0) / total;
      prior[d] = (1 - CONFIG.BAYESIAN_PRIOR_STRENGTH) * observed + CONFIG.BAYESIAN_PRIOR_STRENGTH * (1/3);
    }
    const likelihood: Record<number, number> = {};
    for (const d of [1, 2, 3]) {
      let L = 0.33;
      L += patternConfidence[d] * 0.30;
      L += gapScores[d] * 0.20;
      if (momentumData.trendDirection === 'heating' && momentumData.hotDozen === d) {
        L += CONFIG.MOMENTUM_BOOST * 0.15;
      }
      if (momentumData.trendDirection === 'cooling' && momentumData.coldDozen === d) {
        L += CONFIG.MOMENTUM_BOOST * 0.10;
      }
      likelihood[d] = Math.max(0.05, Math.min(0.95, L));
    }
    const unnormalized: Record<number, number> = {};
    let evidenceTotal = 0;
    for (const d of [1, 2, 3]) {
      unnormalized[d] = likelihood[d] * prior[d];
      evidenceTotal += unnormalized[d];
    }
    const posterior: Record<number, number> = {};
    for (const d of [1, 2, 3]) {
      posterior[d] = evidenceTotal > 0 ? unnormalized[d] / evidenceTotal : 1/3;
    }
    let maxDeviation = 0;
    for (const d of [1, 2, 3]) {
      maxDeviation = Math.max(maxDeviation, Math.abs(posterior[d] - 1/3));
    }
    const evidenceStrength = Math.min(1, (totalSpins / 20) * maxDeviation * 3);
    return {
      posterior,
      prior,
      likelihood,
      evidenceStrength,
      isSignificant: maxDeviation > CONFIG.BAYESIAN_SIGNIFICANCE_THRESHOLD && totalSpins >= 10,
    };
  }
}

// ============================================================
// MOMENTUM DETECTOR v4.0
// ============================================================
class MomentumDetector {
  detect(recentDozens: Dozen[]): MomentumData {
    const shortWindow = CONFIG.MOMENTUM_SHORT_WINDOW;
    const mediumWindow = CONFIG.MOMENTUM_MEDIUM_WINDOW;
    const shortSlice = recentDozens.slice(-shortWindow);
    const mediumSlice = recentDozens.slice(-mediumWindow);
    const shortTerm: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    const mediumTerm: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    for (const d of shortSlice) if (d >= 1 && d <= 3) shortTerm[d]++;
    for (const d of mediumSlice) if (d >= 1 && d <= 3) mediumTerm[d]++;
    for (const d of [1, 2, 3]) {
      shortTerm[d] = shortSlice.length > 0 ? shortTerm[d] / shortSlice.filter(x => x > 0).length || 0 : 0;
      mediumTerm[d] = mediumSlice.length > 0 ? mediumTerm[d] / mediumSlice.filter(x => x > 0).length || 0 : 0;
    }
    const trend: Record<number, number> = {};
    let trendStrength = 0;
    let hotDozen: number | undefined;
    let coldDozen: number | undefined;
    for (const d of [1, 2, 3]) {
      trend[d] = shortTerm[d] - mediumTerm[d];
      trendStrength += Math.abs(trend[d]);
    }
    trendStrength = Math.min(1, trendStrength / 1.5);
    let maxTrend = -Infinity, minTrend = Infinity;
    for (const d of [1, 2, 3]) {
      if (trend[d] > maxTrend) { maxTrend = trend[d]; hotDozen = d; }
      if (trend[d] < minTrend) { minTrend = trend[d]; coldDozen = d; }
    }
    let trendDirection: 'heating' | 'cooling' | 'stable' = 'stable';
    if (trendStrength > 0.3) {
      trendDirection = maxTrend > Math.abs(minTrend) ? 'heating' : 'cooling';
    }
    return { shortTerm, mediumTerm, trend, hotDozen, coldDozen, trendStrength, trendDirection };
  }
}

// ============================================================
// GAP ANALYZER v4.0
// ============================================================
class GapAnalyzer {
  calculateGaps(spins: SpinRecord[]): Record<number, number> {
    const gaps: Record<number, number> = { 1: 999, 2: 999, 3: 999 };
    for (let i = spins.length - 1; i >= 0; i--) {
      const d = spins[i].dozen;
      if (d >= 1 && d <= 3 && gaps[d] === 999) gaps[d] = spins.length - 1 - i;
    }
    return gaps;
  }
  getDueScore(spins: SpinRecord[]): Record<number, number> {
    const gaps = this.calculateGaps(spins);
    const score: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    const maxGap = Math.max(gaps[1], gaps[2], gaps[3], 1);
    for (const d of [1, 2, 3] as const) score[d] = gaps[d] / maxGap;
    return score;
  }
  getOverdueDozens(spins: SpinRecord[]): number[] {
    const gaps = this.calculateGaps(spins);
    const overdue: number[] = [];
    for (const d of [1, 2, 3] as const) if (gaps[d] >= 5) overdue.push(d);
    return overdue;
  }
  getColdestDozen(spins: SpinRecord[]): number {
    const gaps = this.calculateGaps(spins);
    let coldest = 1;
    for (const d of [2, 3] as const) if (gaps[d] > gaps[coldest]) coldest = d;
    return coldest;
  }
}

// ============================================================
// MAIN PREDICTION ENGINE v4.0
// ============================================================
export class RouletteEngine {
  private spins: SpinRecord[] = [];
  private learner: PatternLearner;
  private gapAnalyzer: GapAnalyzer;
  private columnAnalyzer: ColumnAnalyzer;
  private bayesianPredictor: BayesianPredictor;
  private momentumDetector: MomentumDetector;
  private history: HistoryEntry[] = [];
  private uniqueCounter: number = 1;

  private scores = { system1: 0, system2: 0, system3: 0, combined: 0 };
  private stats = {
    system1: { total: 0, correct: 0, streak: 0, bestStreak: 0 },
    system2: { total: 0, correct: 0, streak: 0, bestStreak: 0 },
    system3: { total: 0, correct: 0, streak: 0, bestStreak: 0 },
    combined: { total: 0, correct: 0, streak: 0, bestStreak: 0 },
  };

  private totalPredictions: number = 0;
  private lastPredictions: SystemPrediction | null = null;
  private recentCombinedResults: boolean[] = [];
  private recentActualDozens: Dozen[] = [];

  constructor() {
    this.learner = new PatternLearner();
    this.gapAnalyzer = new GapAnalyzer();
    this.columnAnalyzer = new ColumnAnalyzer();
    this.bayesianPredictor = new BayesianPredictor();
    this.momentumDetector = new MomentumDetector();
  }

  getSpins(): SpinRecord[] { return [...this.spins]; }
  getScores() { return { ...this.scores }; }
  getStats() { return { ...this.stats }; }
  getLastPredictions(): SystemPrediction | null { return this.lastPredictions; }
  getHistory(): HistoryEntry[] { return [...this.history]; }
  
  getEngineInfo() {
    return {
      totalPredictions: this.totalPredictions,
      skippedPredictions: 0,
      predictionRate: 1.0,
      overallWilson: this.learner.getOverallWilsonAccuracy(),
      patternMemorySize: this.learner.getPatternMemories().length,
    };
  }

  addSpin(number: number): { 
    prediction: SystemPrediction; 
    previousResult?: { system1: boolean; system2: boolean; system3: boolean; combined: boolean; previousNumber: number; }
  } {
    const dozen = getDozen(number);
    const column = getColumn(number);
    const spin: SpinRecord = { number, dozen, column, timestamp: Date.now() };

    if (dozen > 0) {
      this.recentActualDozens.push(dozen);
      if (this.recentActualDozens.length > 40) this.recentActualDozens.shift();
    }

    this.columnAnalyzer.addSpin(column);

    let previousResult: { system1: boolean; system2: boolean; system3: boolean; combined: boolean; previousNumber: number } | undefined;
    
    if (this.lastPredictions && this.spins.length > 0) {
      const s1Correct = this.lastPredictions.system1.dozens.includes(dozen);
      const s2Correct = this.lastPredictions.system2.dozens.includes(dozen);
      const s3Correct = this.lastPredictions.system3.dozens.includes(dozen);
      const combinedCorrect = this.lastPredictions.combined.dozens.includes(dozen);

      if (this.lastPredictions.combined.dozens.length > 0) {
        this.scores.system1 += s1Correct ? 1 : -1;
        this.scores.system2 += s2Correct ? 1 : -1;
        this.scores.system3 += s3Correct ? 1 : -1;
        this.scores.combined += combinedCorrect ? 1 : -1;
        this.recentCombinedResults.push(combinedCorrect);
        if (this.recentCombinedResults.length > 40) this.recentCombinedResults.shift();
        this.updateStats('system1', s1Correct);
        this.updateStats('system2', s2Correct);
        this.updateStats('system3', s3Correct);
        this.updateStats('combined', combinedCorrect);
        this.totalPredictions++;
      }

      if (this.lastPredictions.patternKey) {
        this.learner.learn(
          this.lastPredictions.patternKey,
          this.lastPredictions.combined.dozens,
          dozen
        );
      }

      previousResult = { system1: s1Correct, system2: s2Correct, system3: s3Correct, combined: combinedCorrect, previousNumber: number };

      const prevPred = this.lastPredictions;
      const prevCombinedResult = prevPred.combined.dozens.length > 0 
        ? `${prevPred.combined.label} (${prevPred.combined.patternType})`
        : 'wait';
      const prevS1 = prevPred.system1.dozens.length > 0 ? `${prevPred.system1.label}` : 'wait';
      const prevS2 = prevPred.system2.dozens.length > 0 ? `${prevPred.system2.label}` : 'wait';
      const prevS3 = prevPred.system3.dozens.length > 0 ? `${prevPred.system3.label}` : 'wait';
      
      const explanation = combinedCorrect
        ? `${number} = ${prevCombinedResult} ✅ YES +${this.scores.combined > 0 ? 1 : ''}`
        : `${number} = ${prevCombinedResult} ❌ NO ${this.scores.combined < 0 ? this.scores.combined : ''}`;

      this.history.push({
        uniqueId: this.uniqueCounter++,
        result: prevCombinedResult,
        triggerNumber: number,
        totalNumber: this.scores.combined,
        isWin: combinedCorrect,
        isWait: false,
        explanation,
        system1Result: prevS1,
        system2Result: prevS2,
        system3Result: prevS3,
        combinedResult: prevCombinedResult,
        patternType: prevPred.patternType,
        confidence: prevPred.combined.confidence,
        wilsonBound: prevPred.wilsonLowerBound || 0,
        sources: prevPred.combined.sources || [],
      });
    }

    this.spins.push(spin);
    const prediction = this.generatePrediction();
    this.lastPredictions = prediction;
    return { prediction, previousResult };
  }

  private updateStats(system: keyof typeof this.stats, correct: boolean): void {
    const s = this.stats[system];
    s.total++;
    if (correct) {
      s.correct++;
      s.streak = Math.max(0, s.streak) + 1;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
    } else {
      s.streak = Math.min(0, s.streak) - 1;
    }
  }

  private generatePrediction(): SystemPrediction {
    const defaultPred: Prediction = { dozens: [], label: 'Wait', patternType: 'wait', confidence: 0 };

    if (this.spins.length < 3) {
      return {
        system1: { ...defaultPred, label: 'Need 3+ spins' },
        system2: { ...defaultPred, label: 'Need 3+ spins' },
        system3: { ...defaultPred, label: 'Need 3+ spins' },
        combined: { ...defaultPred, label: 'Need 3+ spins' },
        patternKey: '',
        patternType: 'wait',
        smartWait: false,
        waitReason: '',
      };
    }

    const recentSpins = this.spins.slice(-10);
    const dozens = recentSpins.map(s => s.dozen);
    const nonZeroDozens = dozens.filter(d => d !== 0);
    
    if (nonZeroDozens.length < 2) {
      return {
        system1: { ...defaultPred }, system2: { ...defaultPred }, system3: { ...defaultPred },
        combined: { ...defaultPred }, patternKey: '', patternType: 'wait',
        smartWait: false, waitReason: '',
      };
    }

    const last2 = nonZeroDozens.slice(-2).reverse();
    const last3 = nonZeroDozens.slice(-3).reverse();
    const last4 = nonZeroDozens.slice(-4).reverse();
    const last5 = nonZeroDozens.slice(-5).reverse();

    const patternKey2 = last2.join('-');
    const patternKey3 = last3.join('-');
    const patternKey4 = last4.join('-');
    const patternKey5 = last5.join('-');

    let system1Pred: Prediction, system2Pred: Prediction, system3Pred: Prediction;
    let patternType: PatternType = 'wait';

    const deep5 = last5.length === 5 ? DEEP5_SYSTEM[patternKey5] : null;
    const deep4 = last4.length === 4 ? this.checkDeep4Pattern(last4, patternKey4) : null;

    if (deep5) {
      const d = deep5;
      const other = [1, 2, 3].find(x => !d.includes(x)) || 1;
      system1Pred = { dozens: d, label: formatPrediction(d), patternType: 'decay-boosted', confidence: 0.90 };
      system2Pred = { dozens: [d[0], other].sort(), label: formatPrediction([d[0], other].sort()), patternType: 'decay-boosted', confidence: 0.85 };
      system3Pred = { dozens: [d[1], other].sort(), label: formatPrediction([d[1], other].sort()), patternType: 'decay-boosted', confidence: 0.85 };
      patternType = 'decay-boosted';
    } else if (deep4) {
      system1Pred = deep4.system1;
      system2Pred = deep4.system2;
      system3Pred = deep4.system3;
      patternType = deep4.patternType;
    } else if (last3.length === 3 && new Set(last3).size === 3) {
      patternType = 'beem';
      const s1 = BEEM_SYSTEM1[patternKey3] || [];
      const s2 = BEEM_SYSTEM2[patternKey3] || [];
      const s3 = BEEM_SYSTEM3[patternKey3] || [];
      system1Pred = { dozens: s1, label: formatPrediction(s1), patternType: 'beem', confidence: 0.85 };
      system2Pred = { dozens: s2, label: formatPrediction(s2), patternType: 'beem', confidence: 0.85 };
      system3Pred = { dozens: s3, label: formatPrediction(s3), patternType: 'beem', confidence: 0.85 };
    } else {
      const result = this.checkTwoOrSameDozen(last2, patternKey2);
      system1Pred = result.system1;
      system2Pred = result.system2;
      system3Pred = result.system3;
      patternType = result.patternType;
    }

    const pk = patternKey3 || patternKey2;
    system1Pred = this.applyAILearning(system1Pred, pk);
    system2Pred = this.applyAILearning(system2Pred, pk);
    system3Pred = this.applyAILearning(system3Pred, pk);

    // === STEP 2: v4.0 Advanced Analysis ===
    const momentumData = this.momentumDetector.detect(this.recentActualDozens);
    const gapScores = this.gapAnalyzer.getDueScore(this.spins);
    const dozenDist = this.getDozenDistribution();
    const patternConfidence: Record<number, number> = { 1: 0.33, 2: 0.33, 3: 0.33 };
    for (const d of system1Pred.dozens) patternConfidence[d] += 0.1;
    for (const d of system2Pred.dozens) patternConfidence[d] += 0.1;
    for (const d of system3Pred.dozens) patternConfidence[d] += 0.1;
    const bayesianResult = this.bayesianPredictor.predict(dozenDist, this.spins.length, patternConfidence, gapScores, momentumData);

    // === STEP 3: Enhanced Combined Prediction ===
    const combined = this.generateCombinedPredictionV4(
      system1Pred, system2Pred, system3Pred,
      pk, patternKey4, patternKey5,
      momentumData, bayesianResult
    );

    // Smart Wait DISABLED - return combined prediction directly
    const wilsonBound = this.learner.getWilsonAccuracy(pk)?.lower || 0;

    return {
      system1: system1Pred,
      system2: system2Pred,
      system3: system3Pred,
      combined: {
        ...combined,
        shouldWait: false,
      },
      patternKey: pk,
      patternType,
      smartWait: false,
      waitReason: '',
      bayesianScore: bayesianResult.posterior,
      momentumData,
      columnAlignment: this.columnAnalyzer.getColumnDozenOverlap(combined.dozens).overlap,
      wilsonLowerBound: wilsonBound,
    };
  }

  private generateCombinedPredictionV4(
    s1: Prediction, s2: Prediction, s3: Prediction,
    patternKey: string, patternKey4: string, patternKey5: string,
    momentumData: MomentumData,
    bayesianResult: BayesianResult
  ): Prediction {
    const sameStreak = this.detectSameDozenStreak();
    if (sameStreak.streakDozen > 0 && sameStreak.length >= 3) {
      const coldest = this.gapAnalyzer.getColdestDozen(this.spins);
      if (coldest !== sameStreak.streakDozen) {
        return {
          dozens: [sameStreak.streakDozen, coldest].sort(),
          label: formatPrediction([sameStreak.streakDozen, coldest].sort()),
          patternType: 'hot-streak',
          confidence: Math.min(0.82 + sameStreak.length * 0.02, 0.95),
          sources: ['streak', 'gap'],
        };
      }
    }

    const consecutiveMisses = this.learner.getConsecutiveMisses();
    if (consecutiveMisses >= CONFIG.RECOVERY_LEVEL1_MISSES) {
      const recovery = this.recoveryModePredictionV4(consecutiveMisses, momentumData);
      if (recovery) return recovery;
    }

    const voteMap: Record<string, { score: number; sources: string[] }> = {};
    const addVote = (dozens: number[], weight: number, source: string) => {
      if (dozens.length < 2) return;
      const key = [...dozens].sort().join(',');
      if (!voteMap[key]) voteMap[key] = { score: 0, sources: [] };
      voteMap[key].score += weight;
      if (!voteMap[key].sources.includes(source)) voteMap[key].sources.push(source);
    };

    const s1w = this.getSystemWeight('system1');
    const s2w = this.getSystemWeight('system2');
    const s3w = this.getSystemWeight('system3');
    addVote(s1.dozens, s1w * s1.confidence * 2.0, 'sys1');
    addVote(s2.dozens, s2w * s2.confidence * 2.0, 'sys2');
    addVote(s3.dozens, s3w * s3.confidence * 2.0, 'sys3');

    const markovPred = this.learner.getMarkovPrediction(patternKey);
    if (markovPred) {
      const orderWeight = markovPred.order === 3 ? 2.0 : markovPred.order === 2 ? 1.5 : 1.2;
      addVote(markovPred.dozens, markovPred.confidence * orderWeight, `markov${markovPred.order}`);
    }
    
    const deepMarkov = this.learner.getDeepMarkovPrediction(patternKey4, patternKey5);
    if (deepMarkov) {
      addVote(deepMarkov.dozens, deepMarkov.confidence * 1.3, 'deep-markov');
    }

    if (bayesianResult.isSignificant) {
      const bayesSorted = Object.entries(bayesianResult.posterior)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 2)
        .map(([d]) => Number(d));
      if (bayesSorted.length === 2) {
        const bayesConfidence = bayesSorted.reduce((sum, d) => sum + bayesianResult.posterior[d], 0);
        addVote(bayesSorted, bayesConfidence * 1.8, 'bayesian');
      }
    }

    const dueScores = this.gapAnalyzer.getDueScore(this.spins);
    for (const [key, data] of Object.entries(voteMap)) {
      const dozens = key.split(',').map(Number);
      const dueBonus = dozens.reduce((sum, d) => sum + (dueScores[d] || 0), 0);
      voteMap[key].score += dueBonus * 0.7;
    }

    const overdue = this.gapAnalyzer.getOverdueDozens(this.spins);
    if (overdue.length === 1) {
      for (const d of [1, 2, 3] as const) {
        if (d !== overdue[0]) {
          const pair = [overdue[0], d].sort();
          const key = pair.join(',');
          if (!voteMap[key]) voteMap[key] = { score: 0, sources: [] };
          voteMap[key].score += 0.9;
          voteMap[key].sources.push('overdue');
        }
      }
    }

    if (momentumData.trendStrength > 0.25 && momentumData.hotDozen) {
      for (const [key, data] of Object.entries(voteMap)) {
        const dozens = key.split(',').map(Number);
        if (dozens.includes(momentumData.hotDozen)) {
          voteMap[key].score += CONFIG.MOMENTUM_BOOST;
          voteMap[key].sources.push('momentum');
        }
      }
    }

    for (const [key] of Object.entries(voteMap)) {
      const dozens = key.split(',').map(Number);
      const colBonus = this.columnAnalyzer.getColumnDozenOverlap(dozens);
      voteMap[key].score += colBonus.bonus;
      if (colBonus.bonus > 0.05 && !voteMap[key].sources.includes('column')) {
        voteMap[key].sources.push('column');
      }
    }

    const streak = this.learner.detectStreak();
    if (streak.type === 'hot' && streak.hotDozen) {
      for (const [key] of Object.entries(voteMap)) {
        const dozens = key.split(',').map(Number);
        if (dozens.includes(streak.hotDozen)) voteMap[key].score += 0.4;
      }
    } else if (streak.type === 'cold') {
      for (const [key] of Object.entries(voteMap)) voteMap[key].score *= 0.90;
    }

    const recurringMiss = this.learner.getRecurringMissDozen();
    if (recurringMiss) {
      for (const d of [1, 2, 3] as const) {
        if (d !== recurringMiss) {
          const pair = [recurringMiss, d].sort();
          const key = pair.join(',');
          if (!voteMap[key]) voteMap[key] = { score: 0, sources: [] };
          voteMap[key].score += 1.3;
          voteMap[key].sources.push('recurring-miss');
        }
      }
    }

    if (this.recentActualDozens.length >= 10) {
      const last10 = this.recentActualDozens.slice(-10);
      const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
      for (const d of last10) counts[d]++;
      for (const [key] of Object.entries(voteMap)) {
        const dozens = key.split(',').map(Number);
        voteMap[key].score += dozens.reduce((sum, d) => sum + counts[d], 0) * 0.12;
      }
    }

    if (consecutiveMisses >= 2) {
      const lastMissedDozens: number[] = [];
      for (let i = this.history.length - 1; i >= 0 && lastMissedDozens.length < 3; i--) {
        if (!this.history[i].isWin && !this.history[i].isWait) {
          const td = getDozen(this.history[i].triggerNumber);
          if (td > 0) lastMissedDozens.push(td);
        }
      }
      if (lastMissedDozens.length > 0) {
        for (const [key] of Object.entries(voteMap)) {
          const dozens = key.split(',').map(Number);
          const overlap = dozens.filter(d => lastMissedDozens.includes(d)).length;
          if (overlap > 0) voteMap[key].score += overlap * 0.5;
        }
      }
    }

    const sortedVotes = Object.entries(voteMap).sort(([, a], [, b]) => b.score - a.score);
    if (sortedVotes.length === 0) {
      return { dozens: [], label: 'Wait', patternType: 'wait', confidence: 0, sources: [] };
    }

    const [bestKey, bestData] = sortedVotes[0];
    const bestDozens = bestKey.split(',').map(Number);
    const consensusCount = bestData.sources.length;
    const consensusBonus = Math.min(consensusCount * 0.04, 0.15);
    const totalScore = sortedVotes.reduce((sum, [, d]) => sum + d.score, 0);
    const baseConfidence = totalScore > 0 ? Math.min(bestData.score / totalScore, 0.98) : 0;
    const confidence = Math.min(baseConfidence + consensusBonus, 0.98);

    const isAIEnhanced = bestData.sources.some(s => 
      ['bayesian', 'momentum', 'markov3', 'deep-markov', 'column', 'recurring-miss'].includes(s)
    );

    return {
      dozens: bestDozens,
      label: formatPrediction(bestDozens),
      patternType: isAIEnhanced ? 'cross-validated' : s1.patternType,
      confidence,
      sources: bestData.sources,
    };
  }

  private recoveryModePredictionV4(consecutiveMisses: number, momentum: MomentumData): Prediction | null {
    if (this.recentActualDozens.length < 5) return null;
    const lastDozen = this.recentActualDozens[this.recentActualDozens.length - 1];
    if (lastDozen <= 0) return null;
    const coldestDozen = this.gapAnalyzer.getColdestDozen(this.spins);
    const recurringMiss = this.learner.getRecurringMissDozen();
    let predDozens: number[];
    let recoveryType: PatternType;
    
    if (consecutiveMisses >= CONFIG.RECOVERY_LEVEL4_MISSES) {
      if (momentum.hotDozen && momentum.hotDozen !== coldestDozen) {
        predDozens = [momentum.hotDozen, coldestDozen].sort();
        recoveryType = 'momentum-hot';
      } else {
        predDozens = [lastDozen, coldestDozen].sort();
        recoveryType = 'critical-recovery';
      }
    } else if (consecutiveMisses >= CONFIG.RECOVERY_LEVEL3_MISSES) {
      if (recurringMiss && recurringMiss !== coldestDozen) {
        predDozens = [recurringMiss, coldestDozen].sort();
        recoveryType = 'critical-gap';
      } else if (recurringMiss && recurringMiss !== lastDozen) {
        predDozens = [recurringMiss, lastDozen].sort();
        recoveryType = 'recurring-override';
      } else {
        predDozens = [coldestDozen, lastDozen].sort();
        recoveryType = 'gap-last';
      }
    } else if (consecutiveMisses >= CONFIG.RECOVERY_LEVEL2_MISSES) {
      if (coldestDozen !== lastDozen) {
        predDozens = [coldestDozen, lastDozen].sort();
        recoveryType = 'gap-last';
      } else {
        const gaps = this.gapAnalyzer.calculateGaps(this.spins);
        const others = [1, 2, 3].filter(d => d !== lastDozen).sort((a, b) => gaps[b] - gaps[a]);
        predDozens = [lastDozen, others[0]].sort();
        recoveryType = 'gap-secondary';
      }
      if (recurringMiss && !predDozens.includes(recurringMiss)) {
        predDozens = [recurringMiss, predDozens[0]].sort();
        recoveryType = 'recurring-override';
      }
    } else {
      predDozens = [coldestDozen, lastDozen].sort();
      recoveryType = 'gap-last';
    }
    
    predDozens = [...new Set(predDozens)].slice(0, 2);
    if (predDozens.length < 2) {
      const other = [1, 2, 3].find(d => !predDozens.includes(d));
      if (other) predDozens.push(other);
      predDozens.sort();
    }

    return {
      dozens: predDozens,
      label: formatPrediction(predDozens),
      patternType: recoveryType,
      confidence: Math.min(0.78 + consecutiveMisses * 0.015, 0.92),
      sources: ['recovery', 'gap'],
    };
  }

  private checkDeep4Pattern(last4: number[], patternKey4: string) {
    if (last4.length < 4) return null;
    const d = DEEP4_SYSTEM[patternKey4];
    if (!d) return null;
    const other = [1, 2, 3].find(x => !d.includes(x)) || 1;
    return {
      system1: { dozens: d, label: formatPrediction(d), patternType: 'ai-learned' as PatternType, confidence: 0.88 },
      system2: { dozens: [d[0], other].sort(), label: formatPrediction([d[0], other].sort()), patternType: 'ai-learned' as PatternType, confidence: 0.82 },
      system3: { dozens: [d[1], other].sort(), label: formatPrediction([d[1], other].sort()), patternType: 'ai-learned' as PatternType, confidence: 0.82 },
      patternType: 'ai-learned' as PatternType,
    };
  }

  private applyAILearning(pred: Prediction, patternKey: string): Prediction {
    if (pred.dozens.length === 0) return pred;
    const bestAI = this.learner.getBestPredictionForPattern(patternKey);
    if (bestAI && bestAI.length === 2) {
      const aiWeight = this.learner.getPatternWeight(patternKey, bestAI);
      const origWeight = this.learner.getPatternWeight(patternKey, pred.dozens);
      if (aiWeight > origWeight * 1.3) {
        return { dozens: bestAI, label: formatPrediction(bestAI), patternType: 'ai-learned', confidence: Math.min(pred.confidence * 1.1, 0.95) };
      }
    }
    return pred;
  }

  private checkTwoOrSameDozen(last2: number[], patternKey2: string) {
    const dp: Prediction = { dozens: [], label: 'Wait', patternType: 'wait', confidence: 0 };
    if (last2.length < 2) return { system1: dp, system2: dp, system3: dp, patternType: 'wait' as PatternType };
    const [newest, second] = last2;
    if (newest === second) {
      const sameKey = `${newest}-${second}`;
      const pt: Record<string, PatternType> = { '1-1': 'n', '2-2': 'o', '3-3': 'q' };
      return {
        system1: { dozens: SAME_DOZEN_SYSTEM1[sameKey] || [], label: formatPrediction(SAME_DOZEN_SYSTEM1[sameKey] || []), patternType: pt[sameKey] || 'wait', confidence: 0.70 },
        system2: { dozens: SAME_DOZEN_SYSTEM2[sameKey] || [], label: formatPrediction(SAME_DOZEN_SYSTEM2[sameKey] || []), patternType: pt[sameKey] || 'wait', confidence: 0.70 },
        system3: { dozens: SAME_DOZEN_SYSTEM3[sameKey] || [], label: formatPrediction(SAME_DOZEN_SYSTEM3[sameKey] || []), patternType: pt[sameKey] || 'wait', confidence: 0.70 },
        patternType: pt[sameKey] || 'wait',
      };
    }
    const diffKey = `${newest}-${second}`;
    const pt: Record<string, PatternType> = { '1-2': 'new', '2-3': 'i', '1-3': 'j', '3-2': 'k', '3-1': 'll', '2-1': 'm' };
    const s1 = TWO_DOZEN_SYSTEM1[diffKey] || [];
    if (s1.length === 0) return { system1: dp, system2: dp, system3: dp, patternType: 'wait' as PatternType };
    return {
      system1: { dozens: s1, label: formatPrediction(s1), patternType: pt[diffKey] || 'wait', confidence: 0.75 },
      system2: { dozens: TWO_DOZEN_SYSTEM2[diffKey] || [], label: formatPrediction(TWO_DOZEN_SYSTEM2[diffKey] || []), patternType: pt[diffKey] || 'wait', confidence: 0.75 },
      system3: { dozens: TWO_DOZEN_SYSTEM3[diffKey] || [], label: formatPrediction(TWO_DOZEN_SYSTEM3[diffKey] || []), patternType: pt[diffKey] || 'wait', confidence: 0.75 },
      patternType: pt[diffKey] || 'wait',
    };
  }

  private detectSameDozenStreak(): { streakDozen: number; length: number } {
    if (this.recentActualDozens.length < 3) return { streakDozen: 0, length: 0 };
    const last = this.recentActualDozens;
    const lastDozen = last[last.length - 1];
    if (lastDozen <= 0) return { streakDozen: 0, length: 0 };
    let streakLength = 1;
    for (let i = last.length - 2; i >= 0; i--) {
      if (last[i] === lastDozen) streakLength++;
      else break;
    }
    return { streakDozen: lastDozen, length: streakLength };
  }

  private getSystemWeight(system: 'system1' | 'system2' | 'system3'): number {
    const s = this.stats[system];
    if (s.total < 5) return 1.0;
    const winRate = s.correct / s.total;
    const recentWR = this.getRecentSystemWinRate(system);
    const combined = recentWR >= 0 ? (recentWR * 0.75 + winRate * 0.25) : winRate;
    return Math.max(CONFIG.SYSTEM_WEIGHT_MIN, Math.min(CONFIG.SYSTEM_WEIGHT_MAX, combined * 2.8));
  }
  
  private getRecentSystemWinRate(system: 'system1' | 'system2' | 'system3'): number {
    const recentHistory = this.history.slice(-12);
    if (recentHistory.length === 0) return -1;
    let correct = 0, total = 0;
    for (const entry of recentHistory) {
      if (entry.isWait) continue;
      const sysResult = system === 'system1' ? entry.system1Result 
        : system === 'system2' ? entry.system2Result : entry.system3Result;
      if (sysResult !== 'wait') {
        total++;
        const triggerDozen = getDozen(entry.triggerNumber);
        const predicted: number[] = [];
        if (sysResult.includes('1st')) predicted.push(1);
        if (sysResult.includes('2nd')) predicted.push(2);
        if (sysResult.includes('3rd')) predicted.push(3);
        if (predicted.includes(triggerDozen)) correct++;
      }
    }
    return total > 0 ? correct / total : -1;
  }

  undoLastSpin(): boolean {
    if (this.spins.length === 0) return false;
    this.spins.pop();
    if (this.recentActualDozens.length > 0) this.recentActualDozens.pop();
    if (this.recentCombinedResults.length > 0) this.recentCombinedResults.pop();
    this.lastPredictions = null;
    if (this.history.length > 0) { this.history.pop(); this.uniqueCounter = Math.max(1, this.uniqueCounter - 1); }
    return true;
  }

  clear(): void {
    this.spins = [];
    this.history = [];
    this.uniqueCounter = 1;
    this.lastPredictions = null;
    this.recentCombinedResults = [];
    this.recentActualDozens = [];
    this.scores = { system1: 0, system2: 0, system3: 0, combined: 0 };
    this.stats = {
      system1: { total: 0, correct: 0, streak: 0, bestStreak: 0 },
      system2: { total: 0, correct: 0, streak: 0, bestStreak: 0 },
      system3: { total: 0, correct: 0, streak: 0, bestStreak: 0 },
      combined: { total: 0, correct: 0, streak: 0, bestStreak: 0 },
    };
    this.totalPredictions = 0;
    this.skippedPredictions = 0;
    this.learner = new PatternLearner();
    this.columnAnalyzer = new ColumnAnalyzer();
  }

  getDozenDistribution(): Record<number, number> {
    const dist: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    for (const spin of this.spins) dist[spin.dozen] = (dist[spin.dozen] || 0) + 1;
    return dist;
  }

  getColumnDistribution(): Record<number, number> {
    return this.columnAnalyzer.getColumnDistribution();
  }

  getRecentWinRate(): number {
    if (this.stats.combined.total < 5) return 0;
    return this.stats.combined.correct / this.stats.combined.total;
  }
}
