import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Building2, Clock } from 'lucide-react';
import type { Project } from '@/types';

const riskColors = {
  high: { bar: 'bg-red-500', badge: 'bg-red-500/10 text-red-400 border-red-500/20', label: '高风险' },
  medium: { bar: 'bg-amber-500', badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20', label: '中风险' },
  low: { bar: 'bg-emerald-500', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: '低风险' },
};

function formatMoney(n: number) {
  return `${n}万`;
}

export default function ProjectCard({ project }: { project: Project }) {
  const navigate = useNavigate();
  const risk = riskColors[project.riskLevel];
  const usage = project.budget > 0 ? ((project.actualCost / project.budget) * 100).toFixed(0) : '0';

  return (
    <button
      onClick={() => navigate(`/project/${project.id}`)}
      className="w-full text-left bg-zinc-900/80 border border-zinc-800 rounded-xl overflow-hidden hover:-translate-y-0.5 hover:border-zinc-700 hover:shadow-lg hover:shadow-black/20 transition-all duration-200 group"
    >
      {/* Left risk bar */}
      <div className="flex">
        <div className={`w-1 self-stretch ${risk.bar}`} />

        <div className="flex-1 p-4">
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono text-blue-400">{project.code}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded border ${risk.badge}`}>
                  {risk.label}
                </span>
              </div>
              <h3 className="text-sm font-medium text-white group-hover:text-blue-300 transition-colors line-clamp-1">
                {project.name}
              </h3>
            </div>
            <AlertTriangle className={`w-4 h-4 flex-shrink-0 ${
              project.riskLevel === 'high' ? 'text-red-400' : project.riskLevel === 'medium' ? 'text-amber-400' : 'text-emerald-400'
            }`} />
          </div>

          {/* Tags */}
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 bg-zinc-800/80 px-2 py-0.5 rounded">
              <Building2 className="w-3 h-3" />
              {project.clientType}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 bg-zinc-800/80 px-2 py-0.5 rounded">
              <Clock className="w-3 h-3" />
              {project.phase}
            </span>
          </div>

          {/* Budget */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-zinc-500">预算使用</span>
              <span className="text-zinc-300">{usage}%</span>
            </div>
            <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  Number(usage) > 90 ? 'bg-red-500' : Number(usage) > 70 ? 'bg-amber-500' : 'bg-blue-500'
                }`}
                style={{ width: `${Math.min(Number(usage), 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-zinc-500">已发生 {formatMoney(project.actualCost)}</span>
              <span className="text-zinc-500">预算 {formatMoney(project.budget)}</span>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}
