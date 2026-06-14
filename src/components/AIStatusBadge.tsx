import { useEffect } from 'react';
import { useStore } from '@/store/useStore';

export default function AIStatusBadge() {
  const { aiStatus, loadAIStatus } = useStore();

  useEffect(() => {
    loadAIStatus();
  }, [loadAIStatus]);

  return (
    <div className="flex items-center gap-1.5">
      <span className={`w-2 h-2 rounded-full ${aiStatus.configured ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'}`} />
      <span className={`text-[11px] ${aiStatus.configured ? 'text-emerald-400' : 'text-zinc-600'}`}>
        {aiStatus.configured ? `AI已连接 · ${aiStatus.model}` : 'AI未连接'}
      </span>
    </div>
  );
}
