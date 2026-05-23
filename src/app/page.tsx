'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Target, TrendingUp, TrendingDown, RotateCcw, Trash2, Zap,
  BarChart3, Activity, Brain, Crown, Flame, Snowflake,
  Upload, History, Sparkles, AlertCircle, CheckCircle2, XCircle,
  Gauge, ArrowLeftRight, Minus, CircleDot, Cpu, Database,
  Layers, Timer, Percent, Trophy, ZapOff, Eye
} from 'lucide-react';
import {
  isRed, isBlack, RED_NUMBERS, BLACK_NUMBERS,
  getHighLow, getOddEven, getRedBlack,
} from '@/lib/roulette/types';

// ============================================================
// Types
// ============================================================
interface BinaryPrediction {
  value: number;
  label: string;
  confidence: number;
  sources: string[];
  patternType: string;
  votesFor: number;
  votesAgainst: number;
  totalVoters: number;
}

interface BestPrediction {
  category: 'highlow' | 'oddeven' | 'redblack';
  value: number;
  label: string;
  fullLabel: string;
  confidence: number;
  sources: string[];
  patternType: string;
  votesFor: number;
  votesAgainst: number;
  totalVoters: number;
}

interface BinaryPreviousResult {
  correct: boolean;
  predicted: number;
  actual: number;
  spinNumber: number;
}

interface BinaryStat {
  total: number;
  correct: number;
  streak: number;
  bestStreak: number;
  score: number;
}

interface BestPredictionStats {
  total: number;
  wins: number;
  losses: number;
  zeros: number;
  streak: number;
  bestStreak: number;
}

interface BestPredictionHistoryEntry {
  id: number;
  category: string;
  predictedLabel: string;
  predictedValue: number;
  actualNumber: number;
  actualLabel: string;
  actualValue: number;
  isWin: boolean;
  isZero: boolean;
  confidence: number;
  sources: string[];
  timestamp: number;
}

interface SpinData {
  number: number;
  dozen: number;
  column: number;
  timestamp: number;
}

// ============================================================
// Color Maps
// ============================================================
const CATEGORY_META: Record<string, { title: string; subtitle: string; icon: React.ElementType; color1: string; color2: string; label1: string; label2: string; badgeColor1: string; badgeColor2: string }> = {
  highlow: {
    title: 'High / Low',
    subtitle: '1-18 vs 19-36',
    icon: ArrowLeftRight,
    color1: 'bg-sky-100 text-sky-800',
    color2: 'bg-rose-100 text-rose-800',
    label1: 'Low',
    label2: 'High',
    badgeColor1: 'bg-sky-500 text-white',
    badgeColor2: 'bg-rose-500 text-white',
  },
  oddeven: {
    title: 'Odd / Even',
    subtitle: 'Even vs Odd',
    icon: Minus,
    color1: 'bg-violet-100 text-violet-800',
    color2: 'bg-amber-100 text-amber-800',
    label1: 'Even',
    label2: 'Odd',
    badgeColor1: 'bg-violet-500 text-white',
    badgeColor2: 'bg-amber-500 text-white',
  },
  redblack: {
    title: 'Red / Black',
    subtitle: 'Red vs Black',
    icon: CircleDot,
    color1: 'bg-zinc-800 text-white',
    color2: 'bg-red-600 text-white',
    label1: 'Black',
    label2: 'Red',
    badgeColor1: 'bg-zinc-700 text-white',
    badgeColor2: 'bg-red-600 text-white',
  },
};

const BEST_PRED_COLORS: Record<string, Record<number, { bg: string; text: string; border: string; glow: string }>> = {
  highlow: {
    1: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-300', glow: 'shadow-sky-200' },
    2: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-300', glow: 'shadow-rose-200' },
  },
  oddeven: {
    1: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-300', glow: 'shadow-violet-200' },
    2: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-300', glow: 'shadow-amber-200' },
  },
  redblack: {
    1: { bg: 'bg-zinc-900', text: 'text-white', border: 'border-zinc-600', glow: 'shadow-zinc-300' },
    2: { bg: 'bg-red-600', text: 'text-white', border: 'border-red-400', glow: 'shadow-red-300' },
  },
};

const BADGE_BIG_COLORS: Record<string, Record<number, string>> = {
  highlow: { 1: 'bg-sky-500 text-white shadow-sky-300', 2: 'bg-rose-500 text-white shadow-rose-300' },
  oddeven: { 1: 'bg-violet-500 text-white shadow-violet-300', 2: 'bg-amber-500 text-white shadow-amber-300' },
  redblack: { 1: 'bg-zinc-800 text-white shadow-zinc-400', 2: 'bg-red-600 text-white shadow-red-300' },
};

const ALL_SYSTEMS = [
  { name: 'Anti-Streak (5+)', key: 'anti-streak-5+', desc: '5+ streak → predict opposite' },
  { name: 'Anti-Streak (4)', key: 'anti-streak-4', desc: '4-streak → predict opposite' },
  { name: 'Anti-Streak (3)', key: 'anti-streak-3', desc: '3-streak → predict opposite' },
  { name: 'Anti-Streak', key: 'anti-streak', desc: '2-streak → predict opposite' },
  { name: 'Mean Revert Extreme', key: 'mean-revert-extreme', desc: '80%+ imbalance → opposite' },
  { name: 'Mean Reversion (Strong)', key: 'mean-reversion-strong', desc: '70%+ imbalance → opposite' },
  { name: 'Mean Reversion', key: 'mean-reversion', desc: '60%+ imbalance → opposite' },
  { name: 'Learned 3-Spin', key: 'learned-3spin', desc: 'Adaptive 3-spin pattern' },
  { name: 'Learned 4-Spin', key: 'learned-4spin', desc: 'Adaptive 4-spin pattern' },
  { name: 'Learned 5-Spin', key: 'learned-5spin', desc: 'Adaptive 5-spin pattern' },
  { name: 'Markov 1st Order', key: 'markov-1st', desc: 'Learned 1-state transition' },
  { name: 'Markov 2nd Order', key: 'markov-2nd', desc: 'Learned 2-state transition' },
  { name: 'Gap/Due (Extreme)', key: 'gap-due-extreme', desc: '5+ gap → value is due' },
  { name: 'Gap/Due (Strong)', key: 'gap-due-strong', desc: '4+ gap → value is due' },
  { name: 'Gap/Due', key: 'gap-due', desc: '2+ gap → value is due' },
  { name: 'Alternation ABA', key: 'alternation-ABA', desc: 'A-B-A → predict B' },
  { name: 'Alternation ABAB', key: 'alternation-ABAB', desc: 'A-B-A-B → predict A' },
  { name: 'Repeat After Break', key: 'repeat-after-break', desc: 'A-A-B → predict A' },
  { name: 'Streak Statistics', key: 'streak-stat', desc: 'Long streak → predict break' },
  { name: 'Freq Shift (Strong)', key: 'freq-shift-revert', desc: '35%+ short/long divergence' },
  { name: 'Freq Shift (Mild)', key: 'freq-shift-mild', desc: '20%+ short/long divergence' },
  { name: 'Recovery L3', key: 'recovery-L3', desc: '4+ misses → gap recovery (10x)' },
  { name: 'Recovery L2', key: 'recovery-L2', desc: '3+ misses → opposite (7x)' },
  { name: 'Recovery L1', key: 'recovery-L1', desc: '2+ misses → gap recovery (4x)' },
  { name: 'Recovery L1 Alt', key: 'recovery-L1-alt', desc: '2+ misses → opposite (3.5x)' },
  { name: 'Multi-Window Revert', key: 'multi-window-revert', desc: '2/3 windows agree → reversion' },
  { name: 'Multi-Window Unanimous', key: 'multi-window-unanimous', desc: '3/3 windows agree → strong' },
  { name: 'Micro-Alternation', key: 'micro-alt', desc: 'Last 2 same → predict opposite' },
  { name: 'Triple Bias Correct', key: 'triple-bias-correct', desc: 'Last 3 same → predict opposite' },
  { name: 'Cluster (Heavy)', key: 'cluster-heavy', desc: '5/6 same in cluster → opposite' },
  { name: 'Cluster (Lean)', key: 'cluster-lean', desc: '4/6 same in cluster → opposite' },
  { name: 'Cross-Pattern Super', key: 'cross-pattern-super', desc: '3 systems agree → super signal' },
  { name: 'Last-5 Heavy', key: 'last5-heavy', desc: '4/5 same → strong opposite' },
];

// ============================================================
// Helper Components
// ============================================================
function NumberButton({ num, onClick, disabled }: { num: number; onClick: (n: number) => void; disabled?: boolean }) {
  const isZero = num === 0;
  const isRedNum = isRed(num);
  const bgClass = isZero
    ? 'bg-green-600 hover:bg-green-700'
    : isRedNum
    ? 'bg-red-600 hover:bg-red-700'
    : 'bg-zinc-800 hover:bg-zinc-900';

  return (
    <motion.button
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      disabled={disabled}
      onClick={() => onClick(num)}
      className={`${bgClass} text-white font-bold rounded-lg w-10 h-10 sm:w-11 sm:h-11 text-sm flex items-center justify-center transition-colors disabled:opacity-50 shadow-md`}
    >
      {num}
    </motion.button>
  );
}

function StatCard({ label, value, icon: Icon, trend, color, subtext }: {
  label: string; value: string | number; icon: React.ElementType;
  trend?: 'up' | 'down' | 'neutral'; color?: string; subtext?: string;
}) {
  return (
    <Card className="p-4 shadow-sm border-gray-200/80">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-[11px] text-muted-foreground font-medium">{label}</p>
          <p className={`text-2xl font-bold tracking-tight ${color || ''}`}>{value}</p>
          {subtext && <p className="text-[10px] text-muted-foreground">{subtext}</p>}
        </div>
        <div className="flex items-center gap-1">
          <Icon className={`w-5 h-5 ${color || 'text-muted-foreground'}`} />
          {trend === 'up' && <TrendingUp className="w-4 h-4 text-green-500" />}
          {trend === 'down' && <TrendingDown className="w-4 h-4 text-red-500" />}
        </div>
      </div>
    </Card>
  );
}

function MiniBadge({ text, colorClass }: { text: string; colorClass: string }) {
  return (
    <span className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[9px] font-bold ${colorClass}`}>
      {text}
    </span>
  );
}

// ============================================================
// MAIN PAGE
// ============================================================
export default function RoulettePage() {
  const [spins, setSpins] = useState<SpinData[]>([]);
  const [totalSpins, setTotalSpins] = useState(0);
  const [binaryPredictions, setBinaryPredictions] = useState<Record<string, BinaryPrediction | null>>({});
  const [binaryPrevious, setBinaryPrevious] = useState<Record<string, BinaryPreviousResult | null>>({});
  const [binaryStats, setBinaryStats] = useState<Record<string, BinaryStat>>({});
  const [bestPrediction, setBestPrediction] = useState<BestPrediction | null>(null);
  const [bestPredictionStats, setBestPredictionStats] = useState<BestPredictionStats>({ total: 0, wins: 0, losses: 0, zeros: 0, streak: 0, bestStreak: 0 });
  const [bestPredictionHistory, setBestPredictionHistory] = useState<BestPredictionHistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [bulkInput, setBulkInput] = useState('');
  const [sessionId] = useState(() => `session-${Date.now()}`);
  const [lastAddedNumber, setLastAddedNumber] = useState<number | null>(null);
  const [resultFlash, setResultFlash] = useState<'win' | 'loss' | null>(null);

  const apiCall = useCallback(async (body: Record<string, unknown>) => {
    setLoading(true);
    try {
      const res = await fetch('/api/roulette', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, sessionId }),
      });
      const data = await res.json();

      if (data.success || data.spins !== undefined) {
        if (data.spins) setSpins(data.spins);
        if (data.totalSpins !== undefined) setTotalSpins(data.totalSpins);
        if (data.binaryPredictions) setBinaryPredictions(data.binaryPredictions);
        if (data.binaryPreviousResults) setBinaryPrevious(data.binaryPreviousResults);
        if (data.binaryStats) setBinaryStats(data.binaryStats);
        if (data.bestPrediction !== undefined) setBestPrediction(data.bestPrediction);
        if (data.bestPredictionStats) setBestPredictionStats(data.bestPredictionStats);
        if (data.bestPredictionHistory) setBestPredictionHistory(data.bestPredictionHistory);

        if (data.bestPrediction) {
          setResultFlash(null);
        }
        if (data.binaryPreviousResults) {
          let hadWin = false;
          let hadLoss = false;
          for (const cat of ['highlow', 'oddeven', 'redblack'] as string[]) {
            const prev = data.binaryPreviousResults[cat];
            if (prev && prev.actual !== 0) {
              if (prev.correct) hadWin = true;
              else hadLoss = true;
            }
          }
          if (hadWin) {
            setResultFlash('win');
            setTimeout(() => setResultFlash(null), 1200);
          } else if (hadLoss) {
            setResultFlash('loss');
            setTimeout(() => setResultFlash(null), 1200);
          }
        }
      }
      return data;
    } catch (err) {
      console.error('API error:', err);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  const addSpin = useCallback((num: number) => {
    setLastAddedNumber(num);
    apiCall({ action: 'addSpin', number: num });
  }, [apiCall]);

  const addBulkSpins = useCallback(() => {
    const nums = bulkInput
      .split(/[\n,\s]+/)
      .map(s => parseInt(s.trim()))
      .filter(n => !isNaN(n) && n >= 0 && n <= 36);
    if (nums.length === 0) return;
    apiCall({ action: 'addBulkSpins', numbers: nums });
    setBulkInput('');
  }, [bulkInput, apiCall]);

  const undo = useCallback(() => {
    apiCall({ action: 'undo' });
  }, [apiCall]);

  const clearAll = useCallback(() => {
    apiCall({ action: 'clear' });
    setBestPrediction(null);
    setBinaryPredictions({});
    setBinaryPrevious({});
    setBinaryStats({});
    setBestPredictionHistory([]);
    setLastAddedNumber(null);
  }, [apiCall]);

  // Computed values
  const winRate = bestPredictionStats.total > 0
    ? ((bestPredictionStats.wins / bestPredictionStats.total) * 100).toFixed(1)
    : '0.0';

  const totalScore = useMemo(() => {
    let sum = 0;
    for (const cat of ['highlow', 'oddeven', 'redblack']) {
      if (binaryStats[cat]?.score !== undefined) {
        sum += binaryStats[cat].score;
      }
    }
    return sum;
  }, [binaryStats]);

  const activeSystems = useMemo(() => {
    const allSources = new Set<string>();
    for (const cat of ['highlow', 'oddeven', 'redblack'] as string[]) {
      const pred = binaryPredictions[cat];
      if (pred?.sources) {
        pred.sources.forEach(s => allSources.add(s));
      }
    }
    if (bestPrediction?.sources) {
      bestPrediction.sources.forEach(s => allSources.add(s));
    }
    return allSources.size;
  }, [binaryPredictions, bestPrediction]);

  const bestColors = bestPrediction
    ? BEST_PRED_COLORS[bestPrediction.category]?.[bestPrediction.value] || BEST_PRED_COLORS.highlow[1]
    : null;

  const bigBadgeClass = bestPrediction
    ? BADGE_BIG_COLORS[bestPrediction.category]?.[bestPrediction.value] || 'bg-gray-500 text-white'
    : '';

  const categoryLabel = (cat: string): string => {
    const map: Record<string, string> = { highlow: 'High/Low', oddeven: 'Odd/Even', redblack: 'Red/Black' };
    return map[cat] || cat;
  };

  const categoryIcon = (cat: string): React.ElementType => {
    const map: Record<string, React.ElementType> = { highlow: ArrowLeftRight, oddeven: Minus, redblack: CircleDot };
    return map[cat] || Target;
  };

  return (
    <TooltipProvider>
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-white to-slate-50 text-gray-900">
        {/* Flash overlay */}
        <AnimatePresence>
          {resultFlash && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.15 }}
              exit={{ opacity: 0 }}
              className={`fixed inset-0 z-40 pointer-events-none ${resultFlash === 'win' ? 'bg-green-500' : 'bg-red-500'}`}
            />
          )}
        </AnimatePresence>

        {/* Header */}
        <header className="border-b border-gray-200 bg-white/80 backdrop-blur-xl sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-amber-500 flex items-center justify-center shadow-lg">
                <Crown className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold bg-gradient-to-r from-emerald-500 to-amber-500 bg-clip-text text-transparent">
                  Roulette AI Predictor
                </h1>
                <p className="text-xs text-gray-500 hidden sm:block">
                  Quantum Precision Engine v9.0 — 60 AI Systems
                </p>
                <p className="text-xs text-gray-500 sm:hidden">Quantum v9.0</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px] border-emerald-500 text-emerald-600">
                <Brain className="w-3 h-3 mr-1" />
                AI Active
              </Badge>
              {activeSystems > 0 && (
                <Badge variant="outline" className="text-[10px] border-amber-500 text-amber-600">
                  <Cpu className="w-3 h-3 mr-1" />
                  {activeSystems} Systems
                </Badge>
              )}
              <Badge variant="outline" className="text-[10px] border-purple-500 text-purple-600">
                <Layers className="w-3 h-3 mr-1" />
                v9.0
              </Badge>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6 space-y-6">

          {/* Top Stats Row */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            <StatCard
              label="Total Spins"
              value={totalSpins}
              icon={Activity}
              color="text-emerald-600"
            />
            <StatCard
              label="Win Rate"
              value={`${winRate}%`}
              icon={Target}
              trend={parseFloat(winRate) >= 60 ? 'up' : parseFloat(winRate) >= 40 ? 'neutral' : 'down'}
              color={parseFloat(winRate) >= 60 ? 'text-green-600' : parseFloat(winRate) >= 40 ? 'text-amber-600' : 'text-red-600'}
            />
            <StatCard
              label="AI Score"
              value={totalScore}
              icon={Brain}
              trend={totalScore > 0 ? 'up' : totalScore < 0 ? 'down' : 'neutral'}
              color={totalScore > 0 ? 'text-green-600' : totalScore < 0 ? 'text-red-600' : 'text-gray-500'}
              subtext="All categories"
            />
            <StatCard
              label="Best Streak"
              value={bestPredictionStats.bestStreak}
              icon={Flame}
              color="text-amber-600"
            />
            <StatCard
              label="AI Confidence"
              value={bestPrediction ? `${Math.round(bestPrediction.confidence * 100)}%` : '—'}
              icon={Gauge}
              color={bestPrediction && bestPrediction.confidence >= 0.7 ? 'text-emerald-600' : 'text-gray-500'}
              subtext={bestPrediction?.patternType || 'Best prediction'}
            />
            <StatCard
              label="Active Systems"
              value={activeSystems}
              icon={Cpu}
              color="text-purple-600"
              subtext="Voting consensus"
            />
          </div>

          {/* Main Grid: 2 Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* Left Column: Input Area */}
            <div className="lg:col-span-5 space-y-4">

              {/* Number Grid */}
              <Card className="bg-white border-gray-200 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Target className="w-4 h-4 text-emerald-600" />
                    Enter Roulette Number
                  </CardTitle>
                  <CardDescription className="text-gray-500 text-xs">Click a number or use bulk input below</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1.5 justify-center">
                    <NumberButton num={0} onClick={addSpin} disabled={loading} />
                    {Array.from({ length: 36 }, (_, i) => i + 1).map(num => (
                      <NumberButton key={num} num={num} onClick={addSpin} disabled={loading} />
                    ))}
                  </div>

                  <Separator className="my-4 bg-gray-200" />

                  <div className="space-y-2">
                    <label className="text-xs text-gray-500 font-medium">Bulk Input (comma or newline separated)</label>
                    <Textarea
                      placeholder="e.g., 5, 14, 23, 32, 7, 19"
                      value={bulkInput}
                      onChange={e => setBulkInput(e.target.value)}
                      className="bg-gray-50 border-gray-200 text-gray-900 placeholder:text-gray-400 text-sm"
                      rows={2}
                    />
                    <div className="flex gap-2">
                      <Button
                        onClick={addBulkSpins}
                        disabled={loading || !bulkInput.trim()}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                        size="sm"
                      >
                        <Upload className="w-3 h-3 mr-1" />Add All
                      </Button>
                      <Button
                        onClick={undo}
                        disabled={loading || totalSpins === 0}
                        variant="outline"
                        size="sm"
                        className="border-gray-300 text-gray-700 hover:bg-gray-100"
                      >
                        <RotateCcw className="w-3 h-3 mr-1" />Undo
                      </Button>
                      <Button
                        onClick={clearAll}
                        disabled={loading || totalSpins === 0}
                        variant="outline"
                        size="sm"
                        className="border-red-300 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-3 h-3 mr-1" />Clear
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Last Number Display */}
              <AnimatePresence mode="wait">
                {lastAddedNumber !== null && (
                  <motion.div
                    key={lastAddedNumber}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                  >
                    <Card className="bg-white border-gray-200 shadow-sm p-4">
                      <div className="flex items-center justify-center gap-3">
                        <span className="text-sm text-gray-500">Last:</span>
                        <motion.div
                          initial={{ rotateY: 0 }}
                          animate={{ rotateY: 360 }}
                          transition={{ duration: 0.5 }}
                          className={`w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg ${
                            lastAddedNumber === 0
                              ? 'bg-green-600'
                              : isRed(lastAddedNumber)
                              ? 'bg-red-600'
                              : 'bg-zinc-800'
                          }`}
                        >
                          {lastAddedNumber}
                        </motion.div>
                        <div className="flex flex-col gap-1">
                          {lastAddedNumber !== 0 && (
                            <>
                              <MiniBadge
                                text={getHighLow(lastAddedNumber) === 1 ? 'LOW' : 'HIGH'}
                                colorClass={getHighLow(lastAddedNumber) === 1 ? 'bg-sky-100 text-sky-700' : 'bg-rose-100 text-rose-700'}
                              />
                              <MiniBadge
                                text={getOddEven(lastAddedNumber) === 1 ? 'EVEN' : 'ODD'}
                                colorClass={getOddEven(lastAddedNumber) === 1 ? 'bg-violet-100 text-violet-700' : 'bg-amber-100 text-amber-700'}
                              />
                              <MiniBadge
                                text={getRedBlack(lastAddedNumber) === 1 ? 'BLACK' : 'RED'}
                                colorClass={getRedBlack(lastAddedNumber) === 1 ? 'bg-zinc-800 text-white' : 'bg-red-600 text-white'}
                              />
                            </>
                          )}
                          {lastAddedNumber === 0 && (
                            <MiniBadge text="ZERO" colorClass="bg-green-600 text-white" />
                          )}
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right Column: Predictions */}
            <div className="lg:col-span-7 space-y-4">

              {/* ===== HERO: Best AI Prediction ===== */}
              <motion.div
                animate={resultFlash ? { scale: [1, 1.02, 1] } : {}}
                transition={{ duration: 0.3 }}
              >
                <Card className={`bg-white shadow-lg border-2 overflow-hidden relative ${
                  resultFlash === 'win'
                    ? 'border-green-500'
                    : resultFlash === 'loss'
                    ? 'border-red-500'
                    : bestColors
                    ? bestColors.border
                    : 'border-emerald-300'
                }`}>
                  {/* Gradient bg */}
                  <div className={`absolute inset-0 ${bestColors?.bg || 'bg-gradient-to-r from-emerald-500/5 via-transparent to-amber-500/5'}`} />

                  <CardHeader className="pb-2 relative">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-amber-500" />
                        <span className="bg-gradient-to-r from-emerald-500 to-amber-500 bg-clip-text text-transparent font-bold">
                          AI Best Prediction
                        </span>
                      </CardTitle>
                      {bestPrediction?.patternType && (
                        <Badge className="bg-purple-100 text-purple-700 text-[10px]">
                          <Layers className="w-3 h-3 mr-1" />
                          {bestPrediction.patternType}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="relative">
                    {bestPrediction ? (
                      <div className="space-y-4">
                        {/* Big Prediction Badge */}
                        <div className="flex flex-col items-center gap-2 py-2">
                          <motion.div
                            key={`${bestPrediction.category}-${bestPrediction.value}`}
                            initial={{ scale: 0.6, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                            className={`${bigBadgeClass} px-10 py-4 rounded-2xl text-2xl sm:text-3xl font-extrabold shadow-xl tracking-wide`}
                          >
                            {bestPrediction.label.toUpperCase()}
                          </motion.div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs border-gray-300">
                              {categoryLabel(bestPrediction.category)}
                            </Badge>
                            <span className="text-xs text-gray-400">{bestPrediction.fullLabel}</span>
                          </div>
                        </div>

                        {/* Confidence Bar */}
                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs text-gray-500">Confidence</span>
                              <span className="text-sm font-bold text-emerald-600">
                                {Math.round(bestPrediction.confidence * 100)}%
                              </span>
                            </div>
                            <Progress value={bestPrediction.confidence * 100} className="h-3" />
                          </div>
                          <Tooltip>
                            <TooltipTrigger>
                              <Badge variant="outline" className="text-xs border-emerald-200 text-emerald-700 cursor-help whitespace-nowrap">
                                {bestPrediction.votesFor}/{bestPrediction.totalVoters}
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="text-xs">{bestPrediction.votesFor} voted for, {bestPrediction.votesAgainst} against</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>

                        {/* Source Badges */}
                        {bestPrediction.sources && bestPrediction.sources.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            <span className="text-xs text-gray-400 mr-1">Sources:</span>
                            {bestPrediction.sources.map(s => (
                              <Badge key={s} variant="secondary" className="text-[10px] px-1.5 py-0">
                                {s}
                              </Badge>
                            ))}
                          </div>
                        )}

                        {/* Previous Best Result */}
                        {bestPredictionHistory.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex items-center gap-3 pt-2 border-t border-gray-100"
                          >
                            {(() => {
                              const lastH = bestPredictionHistory[bestPredictionHistory.length - 1];
                              if (!lastH) return null;
                              return (
                                <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg flex-1 ${
                                  lastH.isZero
                                    ? 'bg-gray-50 border border-gray-200'
                                    : lastH.isWin
                                    ? 'bg-green-50 border border-green-200'
                                    : 'bg-red-50 border border-red-200'
                                }`}>
                                  {lastH.isZero ? (
                                    <>
                                      <AlertCircle className="w-4 h-4 text-gray-500" />
                                      <span className="text-gray-600">Spin #{lastH.actualNumber} was Zero — N/A</span>
                                    </>
                                  ) : lastH.isWin ? (
                                    <>
                                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                                      <span className="text-green-700 font-medium">WIN!</span>
                                      <span className="text-gray-500">Predicted {lastH.predictedLabel} → Actual {lastH.actualLabel} (#{lastH.actualNumber})</span>
                                    </>
                                  ) : (
                                    <>
                                      <XCircle className="w-4 h-4 text-red-500" />
                                      <span className="text-red-600 font-medium">MISS</span>
                                      <span className="text-gray-500">Predicted {lastH.predictedLabel} → Actual {lastH.actualLabel} (#{lastH.actualNumber})</span>
                                    </>
                                  )}
                                </div>
                              );
                            })()}
                          </motion.div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center py-10 text-gray-500">
                        <div className="text-center">
                          <motion.div
                            animate={{ rotate: [0, 5, -5, 0] }}
                            transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                          >
                            <Target className="w-14 h-14 mx-auto mb-3 opacity-20" />
                          </motion.div>
                          <p className="text-sm font-medium">Enter 2+ numbers to get predictions</p>
                          <p className="text-xs text-gray-400 mt-1">The AI will pick the best binary bet</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              {/* ===== 3 Binary Category Cards ===== */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['highlow', 'oddeven', 'redblack'] as const).map(cat => {
                  const meta = CATEGORY_META[cat];
                  const prediction = binaryPredictions[cat];
                  const prev = binaryPrevious[cat];
                  const stats = binaryStats[cat];
                  const hasPrediction = prediction && prediction.value;
                  const prevCorrect = prev?.correct;
                  const prevIsZero = prev?.actual === 0;

                  return (
                    <motion.div
                      key={cat}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: cat === 'oddeven' ? 0.05 : cat === 'redblack' ? 0.1 : 0 }}
                    >
                      <Card className={`relative overflow-hidden border-2 shadow-sm ${
                        prevCorrect === true
                          ? 'border-green-500'
                          : prevCorrect === false && !prevIsZero
                          ? 'border-red-500'
                          : 'border-gray-200/80'
                      }`}>
                        {prevCorrect !== null && prevCorrect !== undefined && !prevIsZero && (
                          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute top-2 right-2">
                            {prevCorrect
                              ? <CheckCircle2 className="w-5 h-5 text-green-500" />
                              : <XCircle className="w-5 h-5 text-red-500" />
                            }
                          </motion.div>
                        )}
                        {prevIsZero && (
                          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute top-2 right-2">
                            <AlertCircle className="w-5 h-5 text-gray-400" />
                          </motion.div>
                        )}
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm flex items-center gap-2">
                            <meta.icon className="w-4 h-4 text-gray-600" />
                            {meta.title}
                          </CardTitle>
                          <CardDescription className="text-[10px] text-gray-400">{meta.subtitle}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          {hasPrediction ? (
                            <div className="space-y-2">
                              <div className="flex items-center justify-center">
                                <motion.div
                                  key={prediction.value}
                                  initial={{ scale: 0.8, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                                  className={`px-5 py-2 rounded-xl text-base font-bold shadow-lg ${
                                    prediction.value === 1 ? meta.color1 : meta.color2
                                  }`}
                                >
                                  {prediction.label}
                                </motion.div>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-muted-foreground flex-shrink-0">Conf:</span>
                                <Progress value={prediction.confidence * 100} className="h-1.5 flex-1" />
                                <span className="text-xs font-bold">{Math.round(prediction.confidence * 100)}%</span>
                              </div>
                              {prediction.sources && prediction.sources.length > 0 && (
                                <div className="flex flex-wrap gap-0.5">
                                  {prediction.sources.slice(0, 4).map((s: string) => (
                                    <Badge key={s} variant="secondary" className="text-[8px] px-1 py-0">
                                      {s}
                                    </Badge>
                                  ))}
                                  {prediction.sources.length > 4 && (
                                    <span className="text-[8px] text-muted-foreground">+{prediction.sources.length - 4}</span>
                                  )}
                                </div>
                              )}
                              {stats && stats.total > 0 && (
                                <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1 border-t border-gray-100">
                                  <span>
                                    {stats.correct}/{stats.total} (
                                    {stats.total > 0 ? Math.round(stats.correct / stats.total * 100) : 0}%)
                                  </span>
                                  <span className="flex items-center gap-1">
                                    {stats.streak > 0 ? (
                                      <><Flame className="w-3 h-3 text-orange-500" />{stats.streak}W</>
                                    ) : stats.streak < 0 ? (
                                      <><Snowflake className="w-3 h-3 text-sky-500" />{Math.abs(stats.streak)}L</>
                                    ) : (
                                      '—'
                                    )}
                                  </span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-col items-center justify-center py-3 text-gray-400">
                              <Target className="w-6 h-6 mb-1 opacity-30" />
                              <span className="text-xs">Need 2+ spins</span>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ===== Bottom Tabs ===== */}
          <Tabs defaultValue="history" className="w-full">
            <TabsList className="bg-gray-100 border border-gray-200 w-full flex">
              <TabsTrigger value="history" className="flex-1 data-[state=active]:bg-emerald-100 data-[state=active]:text-emerald-700 text-xs sm:text-sm">
                <History className="w-3 h-3 mr-1" />History
              </TabsTrigger>
              <TabsTrigger value="stats" className="flex-1 data-[state=active]:bg-emerald-100 data-[state=active]:text-emerald-700 text-xs sm:text-sm">
                <BarChart3 className="w-3 h-3 mr-1" />Stats
              </TabsTrigger>
              <TabsTrigger value="systems" className="flex-1 data-[state=active]:bg-emerald-100 data-[state=active]:text-emerald-700 text-xs sm:text-sm">
                <Cpu className="w-3 h-3 mr-1" />Systems
              </TabsTrigger>
              <TabsTrigger value="spins" className="flex-1 data-[state=active]:bg-emerald-100 data-[state=active]:text-emerald-700 text-xs sm:text-sm">
                <Activity className="w-3 h-3 mr-1" />Spins
              </TabsTrigger>
            </TabsList>

            {/* History Tab */}
            <TabsContent value="history">
              <Card className="bg-white border-gray-200 shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <History className="w-4 h-4 text-emerald-600" />
                        Best Prediction History
                      </CardTitle>
                      <CardDescription>AI&apos;s top pick results — Total: {bestPredictionStats.total} predictions</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Badge variant="outline" className="border-green-300 text-green-600 text-xs font-bold">
                        {bestPredictionStats.wins}W
                      </Badge>
                      <Badge variant="outline" className="border-red-300 text-red-600 text-xs font-bold">
                        {bestPredictionStats.losses}L
                      </Badge>
                      {bestPredictionStats.zeros > 0 && (
                        <Badge variant="outline" className="border-gray-300 text-gray-500 text-xs font-bold">
                          {bestPredictionStats.zeros}Z
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {bestPredictionHistory.length === 0 ? (
                    <div className="text-center py-10 text-gray-500 text-sm">
                      <Eye className="w-10 h-10 mx-auto mb-2 opacity-20" />
                      <p>Enter numbers to start tracking predictions</p>
                    </div>
                  ) : (
                    <ScrollArea className="h-[500px] max-h-[60vh]">
                      <div className="space-y-1">
                        {bestPredictionHistory.length > 0 && (
                          <div className="text-[10px] text-muted-foreground text-center pb-2 border-b border-gray-100 mb-2">
                            Showing all {bestPredictionHistory.length} predictions
                          </div>
                        )}
                        {bestPredictionHistory.slice().reverse().map(entry => {
                          const CatIcon = categoryIcon(entry.category);
                          return (
                            <motion.div
                              key={entry.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              className={
                                entry.isZero
                                  ? 'flex items-center gap-3 px-3 py-2 rounded-lg text-sm border bg-yellow-400 border-yellow-500'
                                  : entry.isWin
                                  ? 'flex items-center gap-3 px-3 py-2 rounded-lg text-sm border bg-green-500 border-green-600'
                                  : 'flex items-center gap-3 px-3 py-2 rounded-lg text-sm border bg-red-500 border-red-600'
                              }
                            >
                              <span className={
                                entry.isZero ? 'text-xs w-8 text-right font-mono font-bold text-yellow-900' : entry.isWin ? 'text-xs w-8 text-right font-mono font-bold text-white' : 'text-xs w-8 text-right font-mono font-bold text-white'
                              }>#{entry.id}</span>
                              <CatIcon className={
                                entry.isZero ? 'text-yellow-900' : entry.isWin ? 'text-white' : 'text-white'
                              } />
                              <Badge className={
                                entry.isZero
                                  ? 'bg-yellow-500 text-white'
                                  : entry.isWin
                                  ? 'bg-green-600 text-white'
                                  : 'bg-red-600 text-white'
                              }>
                                {categoryLabel(entry.category)}
                              </Badge>
                              <span className={entry.isZero ? 'text-xs font-medium flex-shrink-0 text-yellow-900' : entry.isWin ? 'text-xs font-medium flex-shrink-0 text-white' : 'text-xs font-medium flex-shrink-0 text-white'}>{entry.predictedLabel}</span>
                              <span className={entry.isZero ? 'text-yellow-900' : entry.isWin ? 'text-green-200' : 'text-red-200'}>→</span>
                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                <div className={entry.actualNumber === 0 ? 'w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-[10px] bg-green-600' : isRed(entry.actualNumber) ? 'w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-[10px] bg-red-600' : 'w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-[10px] bg-zinc-800'} />
                                <span className={
                                  entry.isZero ? 'text-xs text-yellow-900' : entry.isWin ? 'text-xs text-white' : 'text-xs text-white'
                                }>{entry.actualLabel}</span>
                              </div>
                              <div className="flex-1" />
                              {entry.isZero ? (
                                <Badge className="text-[10px] bg-yellow-900 text-white font-bold">ZERO</Badge>
                              ) : entry.isWin ? (
                                <Badge className="text-[10px] bg-green-800 text-white font-bold">WIN ✓</Badge>
                              ) : (
                                <Badge className="text-[10px] bg-red-800 text-white font-bold">MISS ✗</Badge>
                              )}
                              <Tooltip>
                                <TooltipTrigger>
                                  <span className={
                                    entry.isZero ? 'text-[10px] w-10 text-right font-mono text-yellow-900' : entry.isWin ? 'text-[10px] w-10 text-right font-mono text-green-200' : 'text-[10px] w-10 text-right font-mono text-red-200'
                                  }>
                                    {Math.round(entry.confidence * 100)}%
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-[10px]">{entry.sources?.join(', ') || 'N/A'}</p>
                                </TooltipContent>
                              </Tooltip>
                            </motion.div>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Stats Tab */}
            <TabsContent value="stats">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(['highlow', 'oddeven', 'redblack'] as const).map(cat => {
                  const meta = CATEGORY_META[cat];
                  const stats = binaryStats[cat];
                  const pred = binaryPredictions[cat];
                  const CatIcon = meta.icon;
                  const wr = stats && stats.total > 0 ? ((stats.correct / stats.total) * 100).toFixed(1) : '0.0';

                  return (
                    <Card key={cat} className="bg-white border-gray-200 shadow-sm">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <CatIcon className="w-4 h-4 text-gray-600" />
                          {meta.title}
                        </CardTitle>
                        <CardDescription className="text-[10px] text-gray-400">{meta.subtitle}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {/* Win Rate */}
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-500">Win Rate</span>
                            <span className={`text-lg font-bold ${
                              parseFloat(wr) >= 60 ? 'text-green-600' : parseFloat(wr) >= 45 ? 'text-amber-600' : 'text-red-600'
                            }`}>
                              {wr}%
                            </span>
                          </div>
                          <Progress value={parseFloat(wr)} className="h-2" />
                        </div>

                        {/* Stat Grid */}
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="bg-gray-50 rounded-lg p-2">
                            <p className="text-lg font-bold text-gray-800">{stats?.total || 0}</p>
                            <p className="text-[10px] text-gray-500">Total Bets</p>
                          </div>
                          <div className="bg-gray-50 rounded-lg p-2">
                            <p className="text-lg font-bold text-green-600">{stats?.correct || 0}</p>
                            <p className="text-[10px] text-gray-500">Correct</p>
                          </div>
                          <div className="bg-gray-50 rounded-lg p-2">
                            <p className={`text-lg font-bold ${(stats?.streak || 0) >= 0 ? 'text-orange-500' : 'text-sky-500'}`}>
                              {stats?.streak || 0 > 0 ? `${stats?.streak}W` : stats?.streak < 0 ? `${Math.abs(stats?.streak || 0)}L` : '—'}
                            </p>
                            <p className="text-[10px] text-gray-500">Current Streak</p>
                          </div>
                          <div className="bg-gray-50 rounded-lg p-2">
                            <p className="text-lg font-bold text-amber-600">{stats?.bestStreak || 0}</p>
                            <p className="text-[10px] text-gray-500">Best Streak</p>
                          </div>
                        </div>

                        {/* Score & Confidence */}
                        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                          <div className="flex items-center gap-1">
                            <Brain className="w-3 h-3 text-gray-400" />
                            <span className="text-xs text-gray-500">Score:</span>
                            <span className={`text-sm font-bold ${(stats?.score || 0) > 0 ? 'text-green-600' : (stats?.score || 0) < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                              {(stats?.score || 0) > 0 ? '+' : ''}{stats?.score || 0}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Gauge className="w-3 h-3 text-gray-400" />
                            <span className="text-xs text-gray-500">Conf:</span>
                            <span className="text-sm font-bold text-emerald-600">
                              {pred ? `${Math.round(pred.confidence * 100)}%` : '—'}
                            </span>
                          </div>
                        </div>

                        {/* Current prediction */}
                        {pred && pred.value && (
                          <div className="pt-2 border-t border-gray-100">
                            <p className="text-[10px] text-gray-400 mb-1">Current Prediction:</p>
                            <div className="flex items-center gap-2">
                              <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                                pred.value === 1 ? meta.color1 : meta.color2
                              }`}>
                                {pred.label}
                              </span>
                              <span className="text-[10px] text-gray-400">
                                {pred.patternType} · {pred.votesFor}v
                              </span>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}

                {/* Overall Best Stats */}
                <Card className="bg-white border-gray-200 shadow-sm sm:col-span-3">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-amber-500" />
                      Overall Best Prediction Stats
                    </CardTitle>
                    <CardDescription>Running totals across all {bestPredictionStats.total} predictions</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 sm:grid-cols-7 gap-3 text-center">
                      <div className="bg-emerald-50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-emerald-700">{bestPredictionStats.total}</p>
                        <p className="text-[10px] text-gray-500">Total Predictions</p>
                      </div>
                      <div className="bg-green-50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-green-600">{bestPredictionStats.wins}</p>
                        <p className="text-[10px] text-gray-500">Wins</p>
                      </div>
                      <div className="bg-red-50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-red-600">{bestPredictionStats.losses}</p>
                        <p className="text-[10px] text-gray-500">Losses</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-gray-500">{bestPredictionStats.zeros}</p>
                        <p className="text-[10px] text-gray-500">Zeros</p>
                      </div>
                      <div className="bg-amber-50 rounded-lg p-3">
                        <p className={`text-2xl font-bold ${
                          bestPredictionStats.total > 0
                            ? parseFloat((bestPredictionStats.wins / bestPredictionStats.total * 100).toFixed(1)) >= 50
                              ? 'text-green-600'
                              : 'text-red-600'
                            : 'text-gray-500'
                        }`}>
                          {bestPredictionStats.total > 0
                            ? ((bestPredictionStats.wins / bestPredictionStats.total) * 100).toFixed(1)
                            : '0.0'}%
                        </p>
                        <p className="text-[10px] text-gray-500">Win Rate</p>
                      </div>
                      <div className="bg-orange-50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-orange-600">{bestPredictionStats.bestStreak}</p>
                        <p className="text-[10px] text-gray-500">Best Streak</p>
                      </div>
                      <div className="bg-purple-50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-purple-600">{totalScore}</p>
                        <p className="text-[10px] text-gray-500">Total AI Score</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Systems Tab */}
            <TabsContent value="systems">
              <Card className="bg-white border-gray-200 shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Cpu className="w-4 h-4 text-purple-600" />
                        Active AI Systems
                      </CardTitle>
                      <CardDescription>All pattern detection and analysis subsystems</CardDescription>
                    </div>
                    <Badge variant="outline" className="border-purple-300 text-purple-600 text-xs">
                      {ALL_SYSTEMS.length} Total Systems
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Gather all active source keys */}
                  {(() => {
                    const activeKeys = new Set<string>();
                    for (const cat of ['highlow', 'oddeven', 'redblack'] as string[]) {
                      const pred = binaryPredictions[cat];
                      if (pred?.sources) pred.sources.forEach(s => activeKeys.add(s));
                      if (bestPrediction?.sources) bestPrediction.sources.forEach(s => activeKeys.add(s));
                    }

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {ALL_SYSTEMS.map(sys => {
                          const isActive = activeKeys.has(sys.key);
                          return (
                            <motion.div
                              key={sys.key}
                              className={`flex items-start gap-3 px-3 py-2.5 rounded-lg border ${
                                isActive
                                  ? 'bg-emerald-50/50 border-emerald-200'
                                  : 'bg-gray-50/50 border-gray-100'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                isActive
                                  ? 'bg-emerald-100 text-emerald-600'
                                  : 'bg-gray-100 text-gray-400'
                              }`}>
                                {isActive ? <Zap className="w-4 h-4" /> : <ZapOff className="w-4 h-4" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-medium text-gray-800">{sys.name}</span>
                                  {isActive && (
                                    <Badge className="text-[8px] bg-emerald-100 text-emerald-700 px-1.5 py-0">
                                      ACTIVE
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-[10px] text-gray-400 mt-0.5">{sys.desc}</p>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Spins Tab */}
            <TabsContent value="spins">
              <Card className="bg-white border-gray-200 shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-600" />
                        Recent Spin History
                      </CardTitle>
                      <CardDescription>Last {spins.length} spins with color coding</CardDescription>
                    </div>
                    <Badge variant="outline" className="border-emerald-300 text-emerald-600 text-xs">
                      {totalSpins} Total
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {spins.length === 0 ? (
                    <div className="text-center py-10 text-gray-500 text-sm">
                      <Activity className="w-10 h-10 mx-auto mb-2 opacity-20" />
                      <p>No spins recorded yet</p>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {spins.slice().reverse().map((spin, idx) => (
                        <motion.div
                          key={`${spin.number}-${spin.timestamp}-${idx}`}
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: Math.min(idx * 0.02, 0.5) }}
                          className="flex flex-col items-center gap-1"
                        >
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md ${
                            spin.number === 0
                              ? 'bg-green-600'
                              : isRed(spin.number)
                              ? 'bg-red-600'
                              : 'bg-zinc-800'
                          }`}>
                            {spin.number}
                          </div>
                          <div className="flex gap-0.5">
                            {spin.number !== 0 && (
                              <>
                                <span className="text-[8px] px-1 py-0.5 rounded font-medium bg-gray-100 text-gray-500">
                                  {getHighLow(spin.number) === 1 ? 'L' : 'H'}
                                </span>
                                <span className="text-[8px] px-1 py-0.5 rounded font-medium bg-gray-100 text-gray-500">
                                  {getOddEven(spin.number) === 1 ? 'E' : 'O'}
                                </span>
                                <span className={`text-[8px] px-1 py-0.5 rounded font-medium ${
                                  isRed(spin.number) ? 'bg-red-100 text-red-600' : 'bg-zinc-200 text-zinc-700'
                                }`}>
                                  {isRed(spin.number) ? 'R' : 'B'}
                                </span>
                              </>
                            )}
                            {spin.number === 0 && (
                              <span className="text-[8px] px-1 py-0.5 rounded font-medium bg-green-100 text-green-700">0</span>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>

        {/* Footer */}
        <footer className="border-t border-gray-200 bg-white/60 backdrop-blur-sm mt-auto">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between text-[10px] text-gray-400">
            <span>Roulette AI Predictor — Neural Precision Engine v8.0</span>
            <div className="flex items-center gap-2">
              <Brain className="w-3 h-3" />
              <span>41 AI Systems · Consensus Voting Engine</span>
            </div>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}
