import type { Issue } from '@/types';

const priorityConfig = {
  high: { dot: 'bg-red-400', label: '高', badge: 'bg-red-500/10 text-red-400' },
  medium: { dot: 'bg-amber-400', label: '中', badge: 'bg-amber-500/10 text-amber-400' },
  low: { dot: 'bg-emerald-400', label: '低', badge: 'bg-emerald-500/10 text-emerald-400' },
};

interface IssueListProps {
  issues: Issue[];
}

export default function IssueList({ issues }: IssueListProps) {
  if (!issues.length) {
    return (
      <div className="text-center py-8 text-zinc-500 text-sm">
        暂无问题记录
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {issues.map((issue, index) => {
        const config = priorityConfig[issue.priority];
        return (
          <div
            key={issue.id}
            className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4 hover:border-zinc-700 transition-colors"
          >
            <div className="flex items-start gap-3">
              {/* Number + dot */}
              <div className="flex items-center gap-2 flex-shrink-0 mt-0.5">
                <span className="text-xs text-zinc-600 font-mono w-5 text-right">{index + 1}</span>
                <span className={`w-2 h-2 rounded-full ${config.dot}`} />
              </div>

              <div className="flex-1 min-w-0">
                {/* Title row */}
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="text-sm font-medium text-white">{issue.title}</h4>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${config.badge}`}>
                    {config.label}
                  </span>
                </div>

                {/* Description */}
                <p className="text-xs text-zinc-400 leading-relaxed mb-2">{issue.description}</p>

                {/* Suggestion */}
                <div className="text-[11px] text-blue-400 bg-blue-500/5 px-2.5 py-1.5 rounded-lg">
                  建议处理：{issue.suggestion}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
