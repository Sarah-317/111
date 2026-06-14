import { Lightbulb, Clock, DollarSign, AlertTriangle, BookOpen } from 'lucide-react';
import type { CaseInference } from '@/types';

interface CaseInferencePanelProps {
  caseInference: CaseInference;
}

function ProbabilityBar({ probability }: { probability: number }) {
  const color = probability >= 70 ? 'bg-red-500' : probability >= 40 ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <div className="flex items-center gap-2 flex-1">
      <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${probability}%` }} />
      </div>
      <span className="text-[11px] text-zinc-300 w-10 text-right">{probability}%</span>
    </div>
  );
}

export default function CaseInferencePanel({ caseInference }: CaseInferencePanelProps) {
  const ci = caseInference;

  return (
    <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5 space-y-4">
      <h3 className="text-sm font-medium text-white flex items-center gap-2">
        <Lightbulb className="w-4 h-4 text-amber-400" />
        AI案例推演
      </h3>

      {/* Cycle & Budget */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-zinc-800/50 rounded-lg p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <Clock className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-[11px] text-zinc-500">平均周期</span>
          </div>
          <span className="text-lg font-bold text-white">{ci.avgCycle}</span>
          <span className="text-xs text-zinc-500 ml-1">天</span>
        </div>
        <div className="bg-zinc-800/50 rounded-lg p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <DollarSign className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-[11px] text-zinc-500">预算范围</span>
          </div>
          <span className="text-sm font-bold text-white">{ci.avgBudget.min}-{ci.avgBudget.max}万</span>
          <span className="text-[11px] text-zinc-500 ml-1">均{ci.avgBudget.avg}万</span>
        </div>
      </div>

      {/* Top Risks */}
      {ci.topRisks.length > 0 && (
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs text-zinc-400">高概率风险</span>
          </div>
          <div className="space-y-2">
            {ci.topRisks.map((r, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs text-zinc-300 w-24 truncate">{r.risk}</span>
                <ProbabilityBar probability={r.probability} />
                <span className="text-[11px] text-zinc-500 w-12 text-right">{r.impact}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Startup Advice */}
      {ci.startupAdvice.length > 0 && (
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Lightbulb className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs text-zinc-400">启动阶段建议</span>
          </div>
          <ul className="space-y-1.5">
            {ci.startupAdvice.map((advice, i) => (
              <li key={i} className="text-xs text-zinc-300 flex items-start gap-2">
                <span className="text-blue-400 mt-0.5">•</span>
                <span>{advice}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Reference Cases */}
      {ci.referenceCases.length > 0 && (
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <BookOpen className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-xs text-zinc-400">参考案例</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {ci.referenceCases.map((ref, i) => (
              <span
                key={i}
                className="text-[11px] text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded cursor-pointer hover:bg-blue-500/20 transition-colors"
              >
                {ref}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
