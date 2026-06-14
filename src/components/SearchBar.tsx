import { useState, useCallback } from 'react';
import { Search, X } from 'lucide-react';
import { useStore } from '@/store/useStore';

export default function SearchBar() {
  const { searchQuery, setSearchQuery, search, clearSearch } = useStore();
  const [localValue, setLocalValue] = useState(searchQuery);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setLocalValue(val);
      setSearchQuery(val);
      if (val.trim()) {
        search(val);
      } else {
        clearSearch();
      }
    },
    [search, setSearchQuery, clearSearch]
  );

  const handleClear = useCallback(() => {
    setLocalValue('');
    clearSearch();
  }, [clearSearch]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && localValue.trim()) {
        search(localValue);
      }
    },
    [localValue, search]
  );

  return (
    <div className="relative w-full max-w-2xl mx-auto">
      <div className="relative flex items-center">
        <Search className="absolute left-4 w-5 h-5 text-zinc-500" />
        <input
          type="text"
          value={localValue}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="输入项目编号或自然语言查询，如 P002"
          className="w-full h-12 pl-12 pr-10 rounded-xl bg-zinc-800/50 backdrop-blur-xl border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all"
        />
        {localValue && (
          <button
            onClick={handleClear}
            className="absolute right-3 w-6 h-6 flex items-center justify-center rounded-full hover:bg-zinc-700 transition-colors"
          >
            <X className="w-3.5 h-3.5 text-zinc-400" />
          </button>
        )}
      </div>
    </div>
  );
}
