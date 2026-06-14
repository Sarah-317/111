import { DollarSign, Clock, ShieldCheck } from 'lucide-react';
import type { RiskAnalysis } from '@/types';

const riskLevelColors = {
  high: { text: 'text-red-400', bg: 'bg-red-500', bgLight: 'bg-red-500/10', border: 'border-red-500/20' },
  medium: { text: 'text-amber-400', bg: 'bg-amber-500', bgLight: 'bg-amber-500/10', border: 'border-amber-500/20' },
  low: { text: 'text-emerald-400', bg: 'bg-emerald-500', bgLight: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
};

const riskLabels = { high: '高风险', medium: '中风险', low: '低风险' };

interface RiskPanelProps {
  riskAnalysis: RiskAnalysis;
}

export default function RiskPanel({ riskAnalysis }: RiskPanelProps) {
  const items = [
    {
      icon: DollarSign,
      label: '成本风险',
      data: riskAnalysis.costRisk,
    },
    {
      icon: Clock,
      label: '周期风险',
      data: riskAnalysis.scheduleRisk,
    },
    {
      icon: ShieldCheck,
      label: '验收风险',
      data: riskAnalysis.acceptanceRisk,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {items.map((item) => {
        const colors = riskLevelColors[item.data.level];
        return (
          <div
            key={item.label}
            className={`bg-zinc-900/80 border border-zinc-800 rounded-xl overflow-hidden`}
          >
            {/* Top color bar */}
            <div className={`h-1 ${colors.bg}`} />

            <div className="p-4">
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <item.icon className={`w-4 h-4 ${colors.text}`} />
                  <span className="text-sm font-medium text-white">{item.label}</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded border ${colors.bgLight} ${colors.text} ${colors.border}`}>
                  {riskLabels[item.data.level]}
                </span>
              </div>

              {/* Score */}
              <div className="flex items-end gap-1 mb-3">
                <span className={`text-3xl font-bold ${colors.text}`}>{item.data.score}</span>
                <span className="text-xs text-zinc-500 mb-1">/3</span>
              </div>

              {/* Usage progress */}
              <div className="mb-3">
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-zinc-500">使用率</span>
                  <span className="text-zinc-300">{item.data.usage}%</span>
                </div>
                <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${colors.bg} transition-all`}
                    style={{ width: `${Math.min(item.data.usage, 100)}%` }}
                  />
                </div>
              </div>

              {/* Description */}
              <p className="text-xs text-zinc-400 mb-2 leading-relaxed">{item.data.description}</p>

              {/* Suggestion */}
              <div className={`text-[11px] p-2 rounded-lg ${colors.bgLight} ${colors.text}`}>
                💡 {item.data.suggestion}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
