import { NextRequest, NextResponse } from 'next/server';
import { RouletteEngine } from '@/lib/roulette/engine';
import { BinaryRouletteEngine } from '@/lib/binary-engine';

// In-memory engine storage per session
const engines = new Map<string, RouletteEngine>();
const binaryEngines = new Map<string, BinaryRouletteEngine>();

function getOrCreateEngine(sessionId: string): RouletteEngine {
  if (!engines.has(sessionId)) {
    engines.set(sessionId, new RouletteEngine());
  }
  return engines.get(sessionId)!;
}

function getOrCreateBinaryEngine(sessionId: string): BinaryRouletteEngine {
  if (!binaryEngines.has(sessionId)) {
    binaryEngines.set(sessionId, new BinaryRouletteEngine());
  }
  return binaryEngines.get(sessionId)!;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, number, numbers, sessionId } = body;

    const sid = sessionId || 'default';
    const engine = getOrCreateEngine(sid);
    const binaryEngine = getOrCreateBinaryEngine(sid);

    switch (action) {
      case 'addSpin': {
        if (typeof number !== 'number' || number < 0 || number > 36) {
          return NextResponse.json({ error: 'Invalid number. Must be 0-36.' }, { status: 400 });
        }

        const result = engine.addSpin(number);
        const binaryResult = binaryEngine.addSpin(number);
        const spins = engine.getSpins();
        const bestPred = binaryEngine.getBestPrediction();
        const bestStats = binaryEngine.getBestPredictionStats();
        const bestHistory = binaryEngine.getBestPredictionHistory();

        return NextResponse.json({
          success: true,
          spins: spins.slice(-20),
          totalSpins: spins.length,
          binaryPredictions: binaryResult.predictions,
          binaryPreviousResults: binaryResult.previousResults,
          binaryStats: binaryEngine.getAllStats(),
          bestPrediction: bestPred,
          bestPredictionStats: bestStats,
          bestPredictionHistory: bestHistory,
        });
      }

      case 'addBulkSpins': {
        if (!Array.isArray(numbers) || numbers.length === 0) {
          return NextResponse.json({ error: 'Invalid numbers array.' }, { status: 400 });
        }

        for (const num of numbers) {
          if (typeof num === 'number' && num >= 0 && num <= 36) {
            engine.addSpin(num);
            binaryEngine.addSpin(num);
          }
        }

        const spins = engine.getSpins();
        const bestPred = binaryEngine.getBestPrediction();
        const bestStats = binaryEngine.getBestPredictionStats();
        const bestHistory = binaryEngine.getBestPredictionHistory();

        return NextResponse.json({
          success: true,
          spins: spins.slice(-20),
          totalSpins: spins.length,
          binaryPredictions: binaryEngine.getAllPredictions(),
          binaryPreviousResults: { highlow: null, oddeven: null, redblack: null },
          binaryStats: binaryEngine.getAllStats(),
          bestPrediction: bestPred,
          bestPredictionStats: bestStats,
          bestPredictionHistory: bestHistory,
        });
      }

      case 'undo': {
        const undone = engine.undoLastSpin();
        const spins = engine.getSpins();
        return NextResponse.json({
          success: undone,
          spins: spins.slice(-20),
          totalSpins: spins.length,
          binaryPredictions: binaryEngine.getAllPredictions(),
          binaryStats: binaryEngine.getAllStats(),
          bestPrediction: binaryEngine.getBestPrediction(),
          bestPredictionStats: binaryEngine.getBestPredictionStats(),
          bestPredictionHistory: binaryEngine.getBestPredictionHistory(),
        });
      }

      case 'clear': {
        engines.delete(sid);
        binaryEngines.delete(sid);
        const freshEngine = getOrCreateEngine(sid);
        return NextResponse.json({
          success: true,
          spins: [],
          totalSpins: 0,
          binaryPredictions: { highlow: null, oddeven: null, redblack: null },
          binaryPreviousResults: { highlow: null, oddeven: null, redblack: null },
          binaryStats: {
            highlow: { total: 0, correct: 0, streak: 0, bestStreak: 0, score: 0 },
            oddeven: { total: 0, correct: 0, streak: 0, bestStreak: 0, score: 0 },
            redblack: { total: 0, correct: 0, streak: 0, bestStreak: 0, score: 0 },
          },
          bestPrediction: null,
          bestPredictionStats: { total: 0, wins: 0, losses: 0, zeros: 0, streak: 0, bestStreak: 0 },
          bestPredictionHistory: [],
        });
      }

      case 'getState': {
        const spins = engine.getSpins();
        return NextResponse.json({
          spins: spins.slice(-20),
          totalSpins: spins.length,
          binaryPredictions: binaryEngine.getAllPredictions(),
          binaryStats: binaryEngine.getAllStats(),
          bestPrediction: binaryEngine.getBestPrediction(),
          bestPredictionStats: binaryEngine.getBestPredictionStats(),
          bestPredictionHistory: binaryEngine.getBestPredictionHistory(),
        });
      }

      default:
        return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
    }
  } catch (error) {
    console.error('Roulette API error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'Roulette AI Prediction Engine v7.0 - Ultra Precision',
    version: '7.0',
    features: [
      'Ultra Precision Engine v7.0 — 22 AI Systems',
      'Binary: High/Low, Odd/Even, Red/Black',
      'Anti-Streak Detection (6 levels: 2/3/4/5/6+)',
      'Weighted Mean Reversion (4 windows × 3 levels, exponential decay)',
      'N-Gram Pattern Matching (2-10 spin adaptive patterns)',
      'Markov Chain (1st/2nd/3rd order with accuracy gating)',
      'Bayesian Probability Updater (real-time posterior estimation)',
      'Momentum Oscillator (Exponential Moving Average)',
      'Chi-Square Non-Randomness Detection (statistical tests)',
      'Cross-Category Correlation Engine (3-way intelligence)',
      'Gap/Due Analysis (3 levels: 2/4/6+ gap)',
      'Run Distribution Analysis (streak statistics + max-break)',
      'Mirror Pattern Detection (sequence reversal matching)',
      'Positional Frequency Analysis (cycle-position aware)',
      'Dynamic Window Optimization (auto-selects best window)',
      'Self-Backtesting Engine (validates on last 5 spins)',
      'Entropy-Based Confidence Gate (skips random sequences)',
      'Exponential Recency Weighting (recent data 5x weight)',
      'Multi-Window Agreement (4-window cross-validation)',
      'Cluster Detection (5/6/8-spin analysis)',
      'Frequency Shift Detection (short vs mid vs long)',
      'Smart Recovery with Category Rotation (L1/L2/L3)',
    ],
  });
}
