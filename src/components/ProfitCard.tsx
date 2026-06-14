import { TrendingUp, TrendingDown, DollarSign, Target } from 'lucide-react';
import type { ProfitAnalysis } from '@/types';

function getProfitColor(margin: number): string {
  if (margin > 30) return 'text-emerald-400';
  if (margin > 15) return 'text-blue-400';
  if (margin > 5) return 'text-amber-400';
  return 'text-red-400';
}

function getProfitBarColor(margin: number): string {
  if (margin > 30) return 'bg-emerald-500';
  if (margin > 15) return 'bg-blue-500';
  if (margin > 5) return 'bg-amber-500';
  return 'bg-red-500';
}

interface ProfitCardProps {
  profitAnalysis: ProfitAnalysis;
}

export default function ProfitCard({ profitAnalysis }: ProfitCardProps) {
  const pa = profitAnalysis;
  const maxAmount = Math.max(pa.contractAmount, pa.actualCost, 1);
  const contractPct = (pa.contractAmount / maxAmount) * 100;
  const costPct = (pa.actualCost / maxAmount) * 100;
  const isProfitPositive = pa.profit >= 0;
  const isFinalProfitPositive = pa.estimatedFinalProfit >= 0;

  return (
    <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5">
      <h3 className="text-sm font-medium text-white mb-4 flex items-center gap-2">
        <DollarSign className="w-4 h-4 text-emerald-400" />
        经营分析
      </h3>

      {/* Contract vs Cost comparison */}
      <div className="space-y-3 mb-4">
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-zinc-500">合同金额</span>
            <span className="text-zinc-300">{pa.contractAmount}万</span>
          </div>
          <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${contractPct}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-zinc-500">已发生成本</span>
            <span className="text-zinc-300">{pa.actualCost}万</span>
          </div>
          <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div className="h-full rounded-full bg-red-500/70 transition-all" style={{ width: `${costPct}%` }} />
          </div>
        </div>
      </div>

      {/* Profit & Margin */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-zinc-800/50 rounded-lg p-3 text-center">
          <span className="text-[11px] text-zinc-500 block mb-1">利润</span>
          <div className="flex items-center justify-center gap-1">
            {isProfitPositive ? (
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            ) : (
              <TrendingDown className="w-4 h-4 text-red-400" />
            )}
            <span className={`text-xl font-bold ${isProfitPositive ? 'text-emerald-400' : 'text-red-400'}`}>
              {isProfitPositive ? '+' : ''}{pa.profit}万
            </span>
          </div>
        </div>
        <div className="bg-zinc-800/50 rounded-lg p-3 text-center">
          <span className="text-[11px] text-zinc-500 block mb-1">利润率</span>
          <span className={`text-xl font-bold ${getProfitColor(pa.profitMargin)}`}>
            {pa.profitMargin}%
          </span>
          <div className="mt-1 h-1 bg-zinc-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${getProfitBarColor(pa.profitMargin)}`}
              style={{ width: `${Math.min(pa.profitMargin, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Budget Variance & Estimated Final Profit */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-2">
          <Target className="w-3.5 h-3.5 text-zinc-500" />
          <div>
            <span className="text-[11px] text-zinc-500 block">预算偏差</span>
            <span className={`text-sm font-medium ${pa.budgetVariance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {pa.budgetVariance >= 0 ? '+' : ''}{pa.budgetVariance}万
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <DollarSign className="w-3.5 h-3.5 text-zinc-500" />
          <div>
            <span className="text-[11px] text-zinc-500 block">预计最终利润</span>
            <span className={`text-sm font-medium ${isFinalProfitPositive ? 'text-emerald-400' : 'text-red-400'}`}>
              {isFinalProfitPositive ? '+' : ''}{pa.estimatedFinalProfit}万
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
