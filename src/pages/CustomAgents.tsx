import { useEffect, useState } from 'react';
import { Plus, Play, Trash2, ChevronDown, ChevronRight, Bot, Sparkles, Loader2 } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { runCustomAgent } from '@/utils/api';
import type { CustomAgentConfig, CustomAgentRunResult } from '@/types';

export default function CustomAgents() {
  const { customAgents, loadCustomAgents, addCustomAgent, removeCustomAgent } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [runInput, setRunInput] = useState('');
  const [runResult, setRunResult] = useState<CustomAgentRunResult | null>(null);
  const [runLoading, setRunLoading] = useState(false);
  const [reasoningOpen, setReasoningOpen] = useState(false);

  // Create form
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2048);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadCustomAgents();
  }, [loadCustomAgents]);

  const selected = customAgents.find((a) => a.id === selectedId) ?? null;

  const handleCreate = async () => {
    if (!name.trim() || !systemPrompt.trim()) return;
    setCreating(true);
    try {
      await addCustomAgent({ name, description, systemPrompt, temperature, maxTokens });
      setName(''); setDescription(''); setSystemPrompt(''); setTemperature(0.7); setMaxTokens(2048);
      setShowCreate(false);
    } catch { /* error handled silently */ }
    setCreating(false);
  };

  const handleRun = async () => {
    if (!selectedId || !runInput.trim()) return;
    setRunLoading(true);
    setRunResult(null);
    try {
      const result = await runCustomAgent(selectedId, runInput);
      setRunResult(result);
    } catch {
      setRunResult({ content: '运行失败，请检查Agent配置或稍后重试。' });
    }
    setRunLoading(false);
  };

  const handleDelete = async (id: string) => {
    await removeCustomAgent(id);
    if (selectedId === id) { setSelectedId(null); setRunResult(null); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Bot className="w-5 h-5 text-blue-400" />
        <h1 className="text-lg font-semibold text-white">自定义Agent</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Agent List */}
        <div className="space-y-3">
          <button
            onClick={() => { setShowCreate(true); setSelectedId(null); setRunResult(null); }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-sm font-medium rounded-xl transition-all"
          >
            <Plus className="w-4 h-4" />
            创建新Agent
          </button>

          <div className="space-y-2">
            {customAgents.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-sm">暂无自定义Agent</div>
            ) : (
              customAgents.map((agent) => (
                <div
                  key={agent.id}
                  className={`bg-zinc-900/80 border rounded-xl p-3 cursor-pointer transition-colors ${
                    selectedId === agent.id ? 'border-blue-500/50 bg-blue-500/5' : 'border-zinc-800 hover:border-zinc-700'
                  }`}
                  onClick={() => { setSelectedId(agent.id); setShowCreate(false); setRunResult(null); }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bot className="w-4 h-4 text-blue-400" />
                      <span className="text-sm text-white font-medium">{agent.name}</span>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(agent.id); }}
                      className="p-1 text-zinc-600 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2">{agent.description}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Detail / Create / Run */}
        <div className="lg:col-span-2">
          {showCreate ? (
            <CreateForm
              name={name} setName={setName}
              description={description} setDescription={setDescription}
              systemPrompt={systemPrompt} setSystemPrompt={setSystemPrompt}
              temperature={temperature} setTemperature={setTemperature}
              maxTokens={maxTokens} setMaxTokens={setMaxTokens}
              creating={creating}
              onSubmit={handleCreate}
              onCancel={() => setShowCreate(false)}
            />
          ) : selected ? (
            <RunPanel
              agent={selected}
              runInput={runInput} setRunInput={setRunInput}
              runResult={runResult}
              runLoading={runLoading}
              reasoningOpen={reasoningOpen} setReasoningOpen={setReasoningOpen}
              onRun={handleRun}
            />
          ) : (
            <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-12 text-center">
              <Bot className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
              <p className="text-zinc-500 text-sm">选择一个Agent查看详情并运行，或创建新Agent</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---- Create Form Sub-component ---- */
function CreateForm(props: {
  name: string; setName: (v: string) => void;
  description: string; setDescription: (v: string) => void;
  systemPrompt: string; setSystemPrompt: (v: string) => void;
  temperature: number; setTemperature: (v: number) => void;
  maxTokens: number; setMaxTokens: (v: number) => void;
  creating: boolean;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const { name, setName, description, setDescription, systemPrompt, setSystemPrompt,
    temperature, setTemperature, maxTokens, setMaxTokens, creating, onSubmit, onCancel } = props;

  return (
    <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5 space-y-4">
      <h2 className="text-sm font-medium text-white flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-blue-400" />
        创建新Agent
      </h2>

      <div>
        <label className="text-xs text-zinc-400 mb-1 block">名称 *</label>
        <input value={name} onChange={(e) => setName(e.target.value)}
          className="w-full bg-zinc-800/80 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500"
          placeholder="例如：项目风险评估专家" />
      </div>

      <div>
        <label className="text-xs text-zinc-400 mb-1 block">描述</label>
        <input value={description} onChange={(e) => setDescription(e.target.value)}
          className="w-full bg-zinc-800/80 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500"
          placeholder="简要描述Agent的用途" />
      </div>

      <div>
        <label className="text-xs text-zinc-400 mb-1 block">系统提示词 *</label>
        <textarea value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} rows={5}
          className="w-full bg-zinc-800/80 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500 resize-none"
          placeholder="定义Agent的行为、角色和输出格式..." />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-zinc-400 mb-1 block">温度 ({temperature.toFixed(1)})</label>
          <input type="range" min="0" max="2" step="0.1" value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="w-full accent-blue-500" />
          <div className="flex justify-between text-[10px] text-zinc-600 mt-0.5">
            <span>精确</span><span>创意</span>
          </div>
        </div>
        <div>
          <label className="text-xs text-zinc-400 mb-1 block">最大Token数</label>
          <input type="number" value={maxTokens} onChange={(e) => setMaxTokens(parseInt(e.target.value) || 2048)}
            className="w-full bg-zinc-800/80 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            min={256} max={8192} />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button onClick={onCancel}
          className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors">
          取消
        </button>
        <button onClick={onSubmit} disabled={creating || !name.trim() || !systemPrompt.trim()}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2">
          {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          创建
        </button>
      </div>
    </div>
  );
}

/* ---- Run Panel Sub-component ---- */
function RunPanel(props: {
  agent: CustomAgentConfig;
  runInput: string; setRunInput: (v: string) => void;
  runResult: CustomAgentRunResult | null;
  runLoading: boolean;
  reasoningOpen: boolean; setReasoningOpen: (v: boolean) => void;
  onRun: () => void;
}) {
  const { agent, runInput, setRunInput, runResult, runLoading, reasoningOpen, setReasoningOpen, onRun } = props;

  return (
    <div className="space-y-4">
      {/* Agent Info Card */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-2">
          <Bot className="w-4 h-4 text-blue-400" />
          <h2 className="text-sm font-medium text-white">{agent.name}</h2>
        </div>
        <p className="text-xs text-zinc-400 mb-3">{agent.description}</p>
        <div className="flex gap-4 text-[11px] text-zinc-500">
          <span>温度: {agent.temperature}</span>
          <span>最大Token: {agent.maxTokens}</span>
          <span>创建于: {new Date(agent.createdAt).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Run Input */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5 space-y-3">
        <label className="text-xs text-zinc-400 block">输入内容</label>
        <textarea value={runInput} onChange={(e) => setRunInput(e.target.value)} rows={3}
          className="w-full bg-zinc-800/80 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500 resize-none"
          placeholder="输入需要Agent处理的内容..." />
        <div className="flex justify-end">
          <button onClick={onRun} disabled={runLoading || !runInput.trim()}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-all flex items-center gap-2">
            {runLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            运行
          </button>
        </div>
      </div>

      {/* Result */}
      {runResult && (
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5 space-y-3">
          <h3 className="text-xs text-zinc-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            运行结果
          </h3>

          {/* Reasoning (collapsible) */}
          {runResult.reasoning && (
            <div className="border border-zinc-800 rounded-lg overflow-hidden">
              <button
                onClick={() => setReasoningOpen(!reasoningOpen)}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-400 hover:bg-zinc-800/50 transition-colors"
              >
                {reasoningOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                推理过程
              </button>
              {reasoningOpen && (
                <div className="px-3 pb-3">
                  <pre className="text-xs text-zinc-400 whitespace-pre-wrap bg-zinc-800/50 rounded-lg p-3 font-mono">
                    {runResult.reasoning}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* Content */}
          <pre className="text-sm text-zinc-200 whitespace-pre-wrap bg-zinc-800/50 rounded-lg p-4 font-mono border border-zinc-700/50">
            {runResult.content}
          </pre>

          {/* Usage */}
          {runResult.usage && (
            <div className="flex gap-4 text-[11px] text-zinc-500 pt-1">
              <span>Prompt: {runResult.usage.prompt_tokens}</span>
              <span>Completion: {runResult.usage.completion_tokens}</span>
              <span>Total: {runResult.usage.total_tokens}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
