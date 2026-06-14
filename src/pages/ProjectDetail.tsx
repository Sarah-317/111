import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Building2, Clock, DollarSign, Star,
  MessageSquare, FileCheck, BookOpen, Sparkles, AlertTriangle,
  TrendingUp, Loader2
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import RiskPanel from '@/components/RiskPanel';
import IssueList from '@/components/IssueList';
import MaterialChecklist from '@/components/MaterialChecklist';
import HealthScoreComponent from '@/components/HealthScore';
import ProfitCard from '@/components/ProfitCard';
import RemediationPanel from '@/components/RemediationPanel';
import CaseInferencePanel from '@/components/CaseInferencePanel';
import { aiRiskAnalysis, aiReportGenerate } from '@/utils/api';

const sentimentConfig = {
  positive: { color: 'text-emerald-400', bg: 'bg-emerald-500/10', label: '正面' },
  neutral: { color: 'text-zinc-400', bg: 'bg-zinc-500/10', label: '中性' },
  negative: { color: 'text-red-400', bg: 'bg-red-500/10', label: '负面' },
};

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentProject, loading, loadProjectDetail } = useStore();
  const [aiRiskLoading, setAiRiskLoading] = useState(false);
  const [aiRiskResult, setAiRiskResult] = useState<string | null>(null);
  const [aiReportLoading, setAiReportLoading] = useState(false);
  const [aiReportResult, setAiReportResult] = useState<string | null>(null);

  useEffect(() => {
    if (id) loadProjectDetail(id);
  }, [id, loadProjectDetail]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="text-center py-20 text-zinc-500">
        <p>未找到项目信息</p>
        <button onClick={() => navigate('/')} className="mt-4 text-blue-400 hover:text-blue-300 text-sm">
          返回指挥台
        </button>
      </div>
    );
  }

  const p = currentProject;
  const budgetUsage = p.budget > 0 ? ((p.actualCost / p.budget) * 100).toFixed(1) : '0';
  const scheduleUsage = p.plannedDays > 0 ? ((p.elapsedDays / p.plannedDays) * 100).toFixed(0) : '0';

  const handleAiRiskAnalysis = async () => {
    if (!id) return;
    setAiRiskLoading(true);
    setAiRiskResult(null);
    try {
      const result = await aiRiskAnalysis(id);
      setAiRiskResult(typeof result === 'string' ? result : JSON.stringify(result, null, 2));
    } catch {
      setAiRiskResult('AI深度归因分析失败，请稍后重试。');
    }
    setAiRiskLoading(false);
  };

  const handleAiReport = async () => {
    if (!id) return;
    setAiReportLoading(true);
    setAiReportResult(null);
    try {
      const result = await aiReportGenerate(id);
      setAiReportResult(typeof result === 'string' ? result : JSON.stringify(result, null, 2));
    } catch {
      setAiReportResult('AI增强报告生成失败，请稍后重试。');
    }
    setAiReportLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/')}
          className="w-8 h-8 rounded-lg bg-zinc-800/80 border border-zinc-700 flex items-center justify-center hover:bg-zinc-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-zinc-400" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-blue-400">{p.code}</span>
          </div>
          <h1 className="text-xl font-semibold text-white">{p.name}</h1>
        </div>
      </div>

      {/* Basic Info Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <Building2 className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-[11px] text-zinc-500">客户类型</span>
          </div>
          <span className="text-sm text-white">{p.clientType}</span>
        </div>
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <Clock className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-[11px] text-zinc-500">当前阶段</span>
          </div>
          <span className="text-sm text-white">{p.phase}</span>
        </div>
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <DollarSign className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-[11px] text-zinc-500">预算使用率</span>
          </div>
          <span className={`text-sm font-medium ${Number(budgetUsage) > 90 ? 'text-red-400' : Number(budgetUsage) > 70 ? 'text-amber-400' : 'text-white'}`}>
            {budgetUsage}%
          </span>
        </div>
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <Clock className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-[11px] text-zinc-500">进度</span>
          </div>
          <span className={`text-sm font-medium ${Number(scheduleUsage) > 90 ? 'text-red-400' : 'text-white'}`}>
            {scheduleUsage}% ({p.elapsedDays}/{p.plannedDays}天)
          </span>
        </div>
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <Star className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-[11px] text-zinc-500">满意度</span>
          </div>
          <span className={`text-sm font-medium ${p.satisfaction >= 4.0 ? 'text-emerald-400' : p.satisfaction >= 3.5 ? 'text-amber-400' : 'text-red-400'}`}>
            {p.satisfaction}/5.0
          </span>
        </div>
      </div>

      {/* Health Score + Profit Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {p.healthScore && <HealthScoreComponent healthScore={p.healthScore} />}
        {p.profitAnalysis && <ProfitCard profitAnalysis={p.profitAnalysis} />}
        {!p.healthScore && !p.profitAnalysis && (
          <div className="lg:col-span-2 bg-zinc-900/80 border border-zinc-800 rounded-xl p-5 text-center text-zinc-500 text-sm py-8">
            暂无健康评分和利润分析数据
          </div>
        )}
      </div>

      {/* Risk Analysis */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-medium text-white">风险分析</h2>
          <span className={`text-[10px] px-2 py-0.5 rounded ${
            p.riskAnalysis.overallLevel === 'high' ? 'bg-red-500/10 text-red-400' :
            p.riskAnalysis.overallLevel === 'medium' ? 'bg-amber-500/10 text-amber-400' :
            'bg-emerald-500/10 text-emerald-400'
          }`}>
            综合评分 {p.riskAnalysis.overallScore}/9
          </span>
          <button
            onClick={handleAiRiskAnalysis}
            disabled={aiRiskLoading}
            className="ml-auto px-3 py-1 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition-all flex items-center gap-1.5"
          >
            {aiRiskLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            AI深度归因
          </button>
        </div>
        <RiskPanel riskAnalysis={p.riskAnalysis} />
        {aiRiskResult && (
          <div className="mt-3 bg-zinc-900/80 border border-blue-500/20 rounded-xl p-4">
            <div className="flex items-center gap-1.5 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-xs text-blue-400 font-medium">AI深度归因分析</span>
            </div>
            <pre className="text-xs text-zinc-300 whitespace-pre-wrap font-mono">{aiRiskResult}</pre>
          </div>
        )}
      </div>

      {/* Issues */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-blue-400" />
          <h2 className="text-sm font-medium text-white">AI 识别问题</h2>
          <span className="text-[10px] text-zinc-500">{p.issues.length} 项</span>
          <button
            onClick={handleAiRiskAnalysis}
            disabled={aiRiskLoading}
            className="ml-auto px-3 py-1 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition-all flex items-center gap-1.5"
          >
            {aiRiskLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            AI整改建议
          </button>
        </div>
        <IssueList issues={p.issues} />
      </div>

      {/* Attribution + Remediation for each issue */}
      {p.issues.some((issue) => (issue.attributions?.length ?? 0) > 0 || (issue.remediations?.length ?? 0) > 0) && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-medium text-white">风险归因与AI整改建议</h2>
          </div>
          <div className="space-y-4">
            {p.issues.map((issue) =>
              (issue.attributions?.length ?? 0) > 0 || (issue.remediations?.length ?? 0) > 0 ? (
                <div key={issue.id}>
                  <div className="text-xs text-zinc-400 mb-2 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                    <span>{issue.title}</span>
                  </div>
                  <RemediationPanel attributions={issue.attributions} remediations={issue.remediations} />
                </div>
              ) : null
            )}
          </div>
        </div>
      )}

      {/* Client Feedback */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <MessageSquare className="w-4 h-4 text-purple-400" />
          <h2 className="text-sm font-medium text-white">客户反馈摘要</h2>
        </div>
        <div className="space-y-2">
          {p.clientFeedback.length === 0 ? (
            <div className="text-center py-6 text-zinc-500 text-sm">暂无客户反馈</div>
          ) : (
            p.clientFeedback.map((fb) => {
              const sc = sentimentConfig[fb.sentiment];
              return (
                <div key={fb.id} className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-zinc-500">{fb.source} · {fb.date}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${sc.bg} ${sc.color}`}>
                      {sc.label}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-300">{fb.content}</p>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Missing Materials + Similar Cases + Case Inference */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <FileCheck className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-medium text-white">缺失材料清单</h2>
          </div>
          <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4">
            <MaterialChecklist materials={p.missingMaterials} />
          </div>
        </div>

        <div>
          {p.caseInference ? (
            <CaseInferencePanel caseInference={p.caseInference} />
          ) : (
            <>
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-blue-400" />
                <h2 className="text-sm font-medium text-white">历史案例推荐</h2>
              </div>
              <div className="space-y-2">
                {p.similarCases.length === 0 ? (
                  <div className="text-center py-6 text-zinc-500 text-sm">暂无相似案例</div>
                ) : (
                  p.similarCases.map((c) => (
                    <div key={c.id} className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-mono text-blue-400">{c.projectCode}</span>
                        <span className="text-[10px] text-zinc-500">相似度 {Math.round(c.similarity * 100)}%</span>
                      </div>
                      <p className="text-xs text-zinc-400 mb-1">{c.projectName}</p>
                      <p className="text-[11px] text-zinc-500">{c.keyTakeaway}</p>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Generate Report Button */}
      <div className="flex justify-end gap-3 pt-2 pb-4">
        <button
          onClick={() => navigate(`/report/${p.id}`)}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-colors flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          生成经营诊断报告
        </button>
        <button
          onClick={handleAiReport}
          disabled={aiReportLoading}
          className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition-all flex items-center gap-2"
        >
          {aiReportLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          AI增强报告
        </button>
      </div>

      {/* AI Report Result */}
      {aiReportResult && (
        <div className="bg-zinc-900/80 border border-purple-500/20 rounded-xl p-5">
          <div className="flex items-center gap-1.5 mb-3">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="text-sm text-purple-400 font-medium">AI增强报告</span>
          </div>
          <pre className="text-xs text-zinc-300 whitespace-pre-wrap font-mono">{aiReportResult}</pre>
        </div>
      )}
    </div>
  );
}

