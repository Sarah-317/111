import type { HealthScore as HealthScoreType } from '@/types';

const gradeColors = {
  A: { text: 'text-emerald-400', bg: 'bg-emerald-500/10', ring: 'stroke-emerald-400' },
  B: { text: 'text-blue-400', bg: 'bg-blue-500/10', ring: 'stroke-blue-400' },
  C: { text: 'text-amber-400', bg: 'bg-amber-500/10', ring: 'stroke-amber-400' },
  D: { text: 'text-red-400', bg: 'bg-red-500/10', ring: 'stroke-red-400' },
};

const dimensions = [
  { key: 'cost' as const, label: '成本', icon: '💰' },
  { key: 'schedule' as const, label: '进度', icon: '⏱️' },
  { key: 'quality' as const, label: '质量', icon: '✅' },
  { key: 'acceptance' as const, label: '验收', icon: '📋' },
  { key: 'risk' as const, label: '风险', icon: '⚠️' },
];

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-400';
  if (score >= 60) return 'text-blue-400';
  if (score >= 40) return 'text-amber-400';
  return 'text-red-400';
}

function getBarColor(score: number): string {
  if (score >= 80) return 'bg-emerald-500';
  if (score >= 60) return 'bg-blue-500';
  if (score >= 40) return 'bg-amber-500';
  return 'bg-red-500';
}

interface HealthScoreProps {
  healthScore: HealthScoreType;
}

export default function HealthScore({ healthScore }: HealthScoreProps) {
  const colors = gradeColors[healthScore.grade];

  return (
    <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5">
      <h3 className="text-sm font-medium text-white mb-4">项目健康评分</h3>

      <div className="flex items-center gap-6">
        {/* Central score ring */}
        <div className="relative w-28 h-28 flex-shrink-0">
          <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
            <circle cx="18" cy="18" r="15.915" fill="none" stroke="#27272a" strokeWidth="2.5" />
            <circle
              cx="18" cy="18" r="15.915" fill="none"
              className={colors.ring}
              strokeWidth="2.5"
              strokeDasharray={`${healthScore.overall} ${100 - healthScore.overall}`}
              strokeDashoffset="0"
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-2xl font-bold ${colors.text}`}>{healthScore.overall}</span>
            <span className={`text-xs font-semibold ${colors.text}`}>{healthScore.grade}级</span>
          </div>
        </div>

        {/* Dimension bars */}
        <div className="flex-1 space-y-2.5">
          {dimensions.map((dim) => {
            const score = healthScore[dim.key];
            return (
              <div key={dim.key} className="flex items-center gap-3">
                <span className="text-xs w-5 text-center">{dim.icon}</span>
                <span className="text-xs text-zinc-400 w-8">{dim.label}</span>
                <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${getBarColor(score)}`}
                    style={{ width: `${score}%` }}
                  />
                </div>
                <span className={`text-xs font-medium w-8 text-right ${getScoreColor(score)}`}>
                  {score}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
