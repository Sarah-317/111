import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, AlertTriangle, DollarSign, ShieldAlert, Crown, TrendingUp } from 'lucide-react';
import { useStore } from '@/store/useStore';
import SearchBar from '@/components/SearchBar';
import ProjectCard from '@/components/ProjectCard';
import AIStatusBadge from '@/components/AIStatusBadge';

export default function Dashboard() {
  const navigate = useNavigate();
  const { projects, searchResults, searchQuery, loading, loadProjects, ceoOverview, loadCEOOverview } = useStore();

  useEffect(() => {
    loadProjects();
    loadCEOOverview();
  }, [loadProjects, loadCEOOverview]);

  const displayProjects = searchQuery.trim() ? searchResults : projects;

  const stats = useMemo(() => {
    const total = projects.length;
    const high = projects.filter((p) => p.riskLevel === 'high').length;
    const overBudget = projects.reduce((sum, p) => sum + (p.actualCost > p.budget ? p.actualCost - p.budget : 0), 0);
    const unclosedRisks = projects.filter((p) => p.riskLevel === 'high' || p.acceptanceRisk === 'high').length;
    return { total, high, overBudget, unclosedRisks };
  }, [projects]);

  const riskDistribution = useMemo(() => {
    const total = projects.length || 1;
    const high = projects.filter((p) => p.riskLevel === 'high').length;
    const medium = projects.filter((p) => p.riskLevel === 'medium').length;
    const low = projects.filter((p) => p.riskLevel === 'low').length;
    return {
      high: { count: high, percent: Math.round((high / total) * 100) },
      medium: { count: medium, percent: Math.round((medium / total) * 100) },
      low: { count: low, percent: Math.round((low / total) * 100) },
    };
  }, [projects]);

  const topDangerProjects = useMemo(() => {
    if (ceoOverview?.topDangerProjects?.length) {
      return ceoOverview.topDangerProjects.slice(0, 3);
    }
    return projects
      .filter((p) => p.riskLevel === 'high')
      .sort((a, b) => (b.actualCost - b.budget) - (a.actualCost - a.budget))
      .slice(0, 3)
      .map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        riskLevel: p.riskLevel,
        healthScore: p.healthScore?.overall ?? 0,
        mainRisk: p.acceptanceRisk === 'high' ? '验收风险' : '成本超支',
        overBudget: Math.max(0, p.actualCost - p.budget),
      }));
  }, [projects, ceoOverview]);

  const serviceTypeProfits = useMemo(() => {
    if (ceoOverview?.serviceTypeProfits?.length) {
      return ceoOverview.serviceTypeProfits;
    }
    const grouped = projects.reduce<Record<string, { count: number; revenue: number; profit: number }>>((acc, p) => {
      const type = p.clientType;
      if (!acc[type]) acc[type] = { count: 0, revenue: 0, profit: 0 };
      acc[type].count++;
      acc[type].revenue += p.contractAmount || p.budget;
      acc[type].profit += (p.contractAmount || p.budget) - p.actualCost;
      return acc;
    }, {});
    return Object.entries(grouped).map(([serviceType, data]) => ({
      serviceType,
      avgProfitMargin: data.revenue > 0 ? Math.round((data.profit / data.revenue) * 100) : 0,
      projectCount: data.count,
      totalRevenue: data.revenue,
      totalProfit: data.profit,
    }));
  }, [projects, ceoOverview]);

  const statCards = [
    { icon: Briefcase, label: '项目总数', value: stats.total, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { icon: AlertTriangle, label: '高风险项目', value: stats.high, color: 'text-red-400', bg: 'bg-red-500/10' },
    { icon: DollarSign, label: '预计超预算', value: `${stats.overBudget}万`, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { icon: ShieldAlert, label: '待闭环风险', value: stats.unclosedRisks, color: 'text-purple-400', bg: 'bg-purple-500/10' },
  ];

  const riskLevelColors = {
    high: 'text-red-400 bg-red-500/10 border-red-500/20',
    medium: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    low: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  };

  const profitBarColor = (margin: number) => {
    if (margin > 30) return 'bg-emerald-500';
    if (margin > 15) return 'bg-blue-500';
    if (margin > 5) return 'bg-amber-500';
    return 'bg-red-500';
  };

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="pt-2 flex items-center gap-4">
        <div className="flex-1">
          <SearchBar />
        </div>
        <div className="flex items-center gap-1.5 bg-zinc-900/80 border border-zinc-800 rounded-xl px-3 py-2">
          <AIStatusBadge />
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-8 h-8 rounded-lg ${card.bg} flex items-center justify-center`}>
                <card.icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <span className="text-xs text-zinc-500">{card.label}</span>
            </div>
            <div className={`text-2xl font-bold ${card.color}`}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* TOP3 Danger Projects + Service Type Profits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TOP3 Danger Projects */}
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Crown className="w-4 h-4 text-red-400" />
            <h3 className="text-sm font-medium text-white">TOP3 危险项目</h3>
          </div>
          {topDangerProjects.length === 0 ? (
            <div className="text-center py-8 text-zinc-500 text-sm">暂无高风险项目</div>
          ) : (
            <div className="space-y-3">
              {topDangerProjects.map((proj, idx) => (
                <button
                  key={proj.id}
                  onClick={() => navigate(`/project/${proj.id}`)}
                  className="w-full text-left bg-zinc-800/50 border border-red-500/20 rounded-lg p-3 hover:bg-zinc-800 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-red-400">#{idx + 1}</span>
                      <span className="text-xs font-mono text-blue-400">{proj.code}</span>
                      <span className="text-sm text-white">{proj.name}</span>
                    </div>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border ${riskLevelColors[proj.riskLevel]}`}>
                      {proj.riskLevel === 'high' ? '高' : proj.riskLevel === 'medium' ? '中' : '低'}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-[11px]">
                    <span className="text-zinc-400">健康分: <span className={proj.healthScore >= 60 ? 'text-amber-400' : 'text-red-400'}>{proj.healthScore}</span></span>
                    <span className="text-zinc-400">主要风险: <span className="text-red-400">{proj.mainRisk}</span></span>
                    <span className="text-zinc-400">超预算: <span className="text-red-400">{proj.overBudget}万</span></span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Service Type Profits */}
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-medium text-white">服务类型利润率对比</h3>
          </div>
          {serviceTypeProfits.length === 0 ? (
            <div className="text-center py-8 text-zinc-500 text-sm">暂无利润数据</div>
          ) : (
            <div className="space-y-3">
              {serviceTypeProfits.map((stp) => (
                <div key={stp.serviceType}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-300">{stp.serviceType}</span>
                      <span className="text-zinc-600">{stp.projectCount}个项目</span>
                    </div>
                    <span className={`font-medium ${stp.avgProfitMargin > 30 ? 'text-emerald-400' : stp.avgProfitMargin > 15 ? 'text-blue-400' : stp.avgProfitMargin > 5 ? 'text-amber-400' : 'text-red-400'}`}>
                      {stp.avgProfitMargin}%
                    </span>
                  </div>
                  <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${profitBarColor(stp.avgProfitMargin)}`}
                      style={{ width: `${Math.min(Math.max(stp.avgProfitMargin, 0), 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-zinc-600 mt-0.5">
                    <span>收入 {stp.totalRevenue}万</span>
                    <span>利润 {stp.totalProfit}万</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Risk Distribution + Project List */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Risk Distribution Donut */}
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5">
          <h3 className="text-sm font-medium text-white mb-4">风险分布</h3>
          <div className="flex justify-center mb-4">
            <div className="relative w-32 h-32">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#27272a" strokeWidth="3" />
                <circle
                  cx="18" cy="18" r="15.915" fill="none"
                  stroke="#10b981" strokeWidth="3"
                  strokeDasharray={`${riskDistribution.low.percent} ${100 - riskDistribution.low.percent}`}
                  strokeDashoffset="0"
                  className="transition-all duration-500"
                />
                <circle
                  cx="18" cy="18" r="15.915" fill="none"
                  stroke="#f59e0b" strokeWidth="3"
                  strokeDasharray={`${riskDistribution.medium.percent} ${100 - riskDistribution.medium.percent}`}
                  strokeDashoffset={`${-riskDistribution.low.percent}`}
                  className="transition-all duration-500"
                />
                <circle
                  cx="18" cy="18" r="15.915" fill="none"
                  stroke="#ef4444" strokeWidth="3"
                  strokeDasharray={`${riskDistribution.high.percent} ${100 - riskDistribution.high.percent}`}
                  strokeDashoffset={`${-(riskDistribution.low.percent + riskDistribution.medium.percent)}`}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-lg font-bold text-white">{projects.length}</div>
                  <div className="text-[10px] text-zinc-500">项目</div>
                </div>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <span className="text-zinc-400">高风险</span>
              </div>
              <span className="text-zinc-300">{riskDistribution.high.count} ({riskDistribution.high.percent}%)</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span className="text-zinc-400">中风险</span>
              </div>
              <span className="text-zinc-300">{riskDistribution.medium.count} ({riskDistribution.medium.percent}%)</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-zinc-400">低风险</span>
              </div>
              <span className="text-zinc-300">{riskDistribution.low.count} ({riskDistribution.low.percent}%)</span>
            </div>
          </div>
        </div>

        {/* Project Grid */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-white">
              {searchQuery.trim() ? `搜索结果 (${displayProjects.length})` : `全部项目 (${projects.length})`}
            </h3>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : displayProjects.length === 0 ? (
            <div className="text-center py-20 text-zinc-500 text-sm">
              {searchQuery.trim() ? '未找到匹配的项目' : '暂无项目数据'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {displayProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
