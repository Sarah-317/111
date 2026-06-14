import { TrendingDown, Clock, BarChart3 } from 'lucide-react';
import type { AttributionItem, RemediationAction } from '@/types';

const difficultyConfig = {
  easy: { label: '易', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  medium: { label: '中', badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  hard: { label: '难', badge: 'bg-red-500/10 text-red-400 border-red-500/20' },
};

const priorityConfig = {
  high: { label: '高优先', badge: 'bg-red-500/10 text-red-400' },
  medium: { label: '中优先', badge: 'bg-amber-500/10 text-amber-400' },
  low: { label: '低优先', badge: 'bg-zinc-500/10 text-zinc-400' },
};

interface RemediationPanelProps {
  attributions?: AttributionItem[];
  remediations?: RemediationAction[];
}

function AttributionBars({ attributions }: { attributions: AttributionItem[] }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 mb-2">
        <BarChart3 className="w-3.5 h-3.5 text-zinc-400" />
        <span className="text-xs text-zinc-400">风险归因</span>
      </div>
      {attributions.map((attr, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-xs text-zinc-300 w-20 truncate">{attr.factor}</span>
          <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-500 transition-all"
              style={{ width: `${attr.ratio * 100}%` }}
            />
          </div>
          <span className="text-[11px] text-zinc-400 w-10 text-right">{Math.round(attr.ratio * 100)}%</span>
          <span className="text-[11px] text-zinc-500 w-16 text-right">{attr.amount}万</span>
        </div>
      ))}
    </div>
  );
}

function RemediationList({ remediations }: { remediations: RemediationAction[] }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-2">
        <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />
        <span className="text-xs text-zinc-400">AI整改建议</span>
      </div>
      {remediations.map((rem) => {
        const diff = difficultyConfig[rem.difficulty];
        const prio = priorityConfig[rem.priority];
        return (
          <div
            key={rem.id}
            className="bg-zinc-800/50 border border-zinc-700/50 rounded-lg p-3"
          >
            <div className="flex items-start justify-between mb-1.5">
              <h4 className="text-sm text-white font-medium">{rem.title}</h4>
              <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                <span className={`text-[10px] px-1.5 py-0.5 rounded border ${diff.badge}`}>
                  {diff.label}
                </span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded ${prio.badge}`}>
                  {prio.label}
                </span>
              </div>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed mb-2">{rem.description}</p>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                <Clock className="w-3 h-3" />
                <span>{rem.timeline}</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-zinc-500">预计节省</span>
                <span className="text-lg font-bold text-emerald-400">{rem.estimatedSaving}万</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function RemediationPanel({ attributions, remediations }: RemediationPanelProps) {
  const hasAttributions = attributions && attributions.length > 0;
  const hasRemediations = remediations && remediations.length > 0;

  if (!hasAttributions && !hasRemediations) {
    return (
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5">
        <p className="text-sm text-zinc-500 text-center py-4">暂无归因和整改建议</p>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5 space-y-5">
      {hasAttributions && <AttributionBars attributions={attributions!} />}
      {hasAttributions && hasRemediations && <div className="border-t border-zinc-800" />}
      {hasRemediations && <RemediationList remediations={remediations!} />}
    </div>
  );
}
