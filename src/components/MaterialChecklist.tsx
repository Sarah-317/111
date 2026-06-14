import { CheckCircle2, XCircle } from 'lucide-react';
import type { MaterialCheck } from '@/types';

interface MaterialChecklistProps {
  materials: MaterialCheck[];
}

export default function MaterialChecklist({ materials }: MaterialChecklistProps) {
  if (!materials.length) {
    return (
      <div className="text-center py-8 text-zinc-500 text-sm">
        材料齐全，无需补充
      </div>
    );
  }

  // Group by category
  const grouped = materials.reduce<Record<string, MaterialCheck[]>>((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  const completeCount = materials.filter((m) => m.isComplete).length;
  const totalCount = materials.length;

  return (
    <div>
      {/* Summary */}
      <div className="flex items-center gap-2 mb-4">
        <div className="h-1.5 flex-1 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              completeCount === totalCount ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
            style={{ width: `${totalCount > 0 ? (completeCount / totalCount) * 100 : 0}%` }}
          />
        </div>
        <span className="text-xs text-zinc-400">
          {completeCount}/{totalCount} 已完成
        </span>
      </div>

      {/* Grouped items */}
      <div className="space-y-4">
        {Object.entries(grouped).map(([category, items]) => (
          <div key={category}>
            <h4 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">
              {category}
            </h4>
            <div className="space-y-1.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg ${
                    item.isComplete ? 'bg-emerald-500/5' : 'bg-red-500/5'
                  }`}
                >
                  {item.isComplete ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                  )}
                  <span
                    className={`text-sm ${
                      item.isComplete ? 'text-zinc-300' : 'text-red-300'
                    }`}
                  >
                    {item.name}
                  </span>
                  {!item.isComplete && (
                    <span className="text-[10px] text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded ml-auto">
                      缺失
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
