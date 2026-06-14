import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Download, Loader2, CheckCircle2, Circle, AlertCircle } from 'lucide-react';
import { useStore } from '@/store/useStore';
import type { ReportSection } from '@/types';

const moduleOptions = [
  { key: 'overview', label: '项目概况', description: '基本信息与关键指标' },
  { key: 'risk', label: '风险分析', description: '成本/周期/验收风险评估' },
  { key: 'feedback', label: '客户反馈', description: '客户满意度与反馈摘要' },
  { key: 'materials', label: '缺失材料', description: '交付材料完整性检查' },
  { key: 'suggestions', label: '建议行动', description: 'AI 生成的改进建议' },
  { key: 'profit', label: '经营分析', description: '合同金额、利润与利润率分析' },
];

const sectionTypeIcons: Record<string, string> = {
  overview: '📊',
  risk: '⚠️',
  feedback: '💬',
  materials: '📋',
  suggestions: '💡',
  profit: '💰',
};

export default function Report() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { report, reportLoading, generateProjectReport, currentProject, loadProjectDetail } = useStore();

  const [selectedModules, setSelectedModules] = useState<string[]>([
    'overview', 'risk', 'feedback', 'materials', 'suggestions', 'profit',
  ]);

  useEffect(() => {
    if (id && !currentProject) loadProjectDetail(id);
  }, [id, currentProject, loadProjectDetail]);

  const toggleModule = (key: string) => {
    setSelectedModules((prev) =>
      prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key]
    );
  };

  const handleGenerate = () => {
    if (id && selectedModules.length > 0) {
      generateProjectReport(id, selectedModules);
    }
  };

  const projectName = currentProject?.name ?? id ?? '';
  const projectCode = currentProject?.code ?? '';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="w-8 h-8 rounded-lg bg-zinc-800/80 border border-zinc-700 flex items-center justify-center hover:bg-zinc-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-zinc-400" />
        </button>
        <div>
          <h1 className="text-xl font-semibold text-white">经营诊断报告</h1>
          <p className="text-xs text-zinc-500">{projectCode} {projectName}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Config */}
        <div className="space-y-4">
          <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4">
            <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-400" />
              报告模块
            </h3>
            <div className="space-y-2">
              {moduleOptions.map((mod) => (
                <button
                  key={mod.key}
                  onClick={() => toggleModule(mod.key)}
                  className={`w-full flex items-start gap-3 p-2.5 rounded-lg text-left transition-colors ${
                    selectedModules.includes(mod.key)
                      ? 'bg-blue-500/10 border border-blue-500/20'
                      : 'bg-zinc-800/50 border border-transparent hover:bg-zinc-800'
                  }`}
                >
                  {selectedModules.includes(mod.key) ? (
                    <CheckCircle2 className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-zinc-600 mt-0.5 flex-shrink-0" />
                  )}
                  <div>
                    <div className="text-sm text-white">{mod.label}</div>
                    <div className="text-[11px] text-zinc-500">{mod.description}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={reportLoading || selectedModules.length === 0}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-700 disabled:text-zinc-500 text-white text-sm font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {reportLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                生成中...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                生成报告
              </>
            )}
          </button>

          {report && (
            <button className="w-full py-2.5 bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 text-white text-sm font-medium rounded-xl transition-colors flex items-center justify-center gap-2">
              <Download className="w-4 h-4" />
              导出 PDF
            </button>
          )}
        </div>

        {/* Right: Preview */}
        <div className="lg:col-span-2">
          <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-6 min-h-[600px]">
            {!report ? (
              <div className="flex flex-col items-center justify-center h-96 text-zinc-500">
                <FileText className="w-12 h-12 mb-3 text-zinc-700" />
                <p className="text-sm">选择模块后点击「生成报告」</p>
                <p className="text-xs text-zinc-600 mt-1">报告将在此处预览</p>
              </div>
            ) : (
              /* A4-style white preview */
              <div className="bg-white rounded-lg shadow-2xl shadow-black/30 p-8 max-w-2xl mx-auto">
                {/* Report Header */}
                <div className="border-b border-gray-200 pb-4 mb-6">
                  <h2 className="text-lg font-bold text-gray-900">经营诊断报告</h2>
                  <p className="text-xs text-gray-500 mt-1">
                    {projectCode} · {projectName} · 生成时间 {new Date(report.generatedAt).toLocaleString('zh-CN')}
                  </p>
                </div>

                {/* Sections */}
                <div className="space-y-6">
                  {report.sections.map((section: ReportSection, idx: number) => (
                    <div key={idx}>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm">{sectionTypeIcons[section.type] ?? '📄'}</span>
                        <h3 className="text-sm font-semibold text-gray-800">{section.title}</h3>
                      </div>
                      <div className="text-xs text-gray-600 leading-relaxed whitespace-pre-wrap pl-6">
                        {section.content}
                      </div>
                      {/* Source annotation */}
                      <div className="mt-2 pl-6 flex items-center gap-1 text-[10px] text-blue-500">
                        <AlertCircle className="w-3 h-3" />
                        <span>结论来源：AI 基于项目数据分析生成</span>
                      </div>
                      {/* Human review point */}
                      <div className="mt-1 pl-6 flex items-center gap-1 text-[10px] text-amber-600">
                        <AlertCircle className="w-3 h-3" />
                        <span>人工复核点：请项目负责人确认以上结论</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
