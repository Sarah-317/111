import type { Project, CEOOverview, ServiceTypeProfit, HealthScore } from '../../shared/types.js'
import { getAllProjects, calcHealthScore } from './searchAgent.js'
import { analyzeRisk } from './riskAgent.js'

function getProjectHealthWithRisk(project: Project): { healthScore: HealthScore; riskAnalysis: ReturnType<typeof analyzeRisk> } {
  const riskAnalysis = analyzeRisk(project)
  const healthScore = calcHealthScore(project, riskAnalysis)
  return { healthScore, riskAnalysis }
}

export function getCEOOverview(): CEOOverview {
  const projects = getAllProjects()

  const totalProjects = projects.length
  const highRiskCount = projects.filter((p) => p.riskLevel === 'high').length

  // 超预算总额
  const totalOverBudget = projects.reduce((sum, p) => {
    const over = p.actualCost - p.budget
    return sum + Math.max(0, over)
  }, 0)

  // 待闭环风险数 = 高风险 + 中风险项目数 * 各自的 issue 数（简化：按风险等级加权）
  const unclosedRisks = projects.reduce((sum, p) => {
    if (p.riskLevel === 'high') return sum + 3
    if (p.riskLevel === 'medium') return sum + 1
    return sum
  }, 0)

  // TOP3 危险项目
  const projectHealthMap = projects.map((p) => {
    const { healthScore, riskAnalysis } = getProjectHealthWithRisk(p)
    const overBudget = Math.max(0, p.actualCost - p.budget)

    // 主要风险描述
    let mainRisk = '无明显风险'
    if (riskAnalysis.costRisk.level === 'high') {
      mainRisk = '成本超支'
    } else if (riskAnalysis.scheduleRisk.level === 'high') {
      mainRisk = '项目延期'
    } else if (riskAnalysis.acceptanceRisk.level === 'high') {
      mainRisk = '验收风险高'
    } else if (riskAnalysis.costRisk.level === 'medium') {
      mainRisk = '成本接近预算'
    } else if (riskAnalysis.scheduleRisk.level === 'medium') {
      mainRisk = '进度接近上限'
    }

    return {
      id: p.id,
      code: p.code,
      name: p.name,
      riskLevel: p.riskLevel,
      healthScore: healthScore.overall,
      mainRisk,
      overBudget,
    }
  })

  const topDangerProjects = projectHealthMap
    .sort((a, b) => a.healthScore - b.healthScore)
    .slice(0, 3)

  // 服务类型利润
  const clientTypeMap = new Map<string, { revenues: number; profits: number; count: number }>()
  for (const p of projects) {
    const profit = p.contractAmount - p.actualCost
    const existing = clientTypeMap.get(p.clientType)
    if (existing) {
      existing.revenues += p.contractAmount
      existing.profits += profit
      existing.count++
    } else {
      clientTypeMap.set(p.clientType, { revenues: p.contractAmount, profits: profit, count: 1 })
    }
  }

  const serviceTypeProfits: ServiceTypeProfit[] = Array.from(clientTypeMap.entries()).map(
    ([serviceType, data]) => ({
      serviceType,
      avgProfitMargin: Number(((data.profits / data.revenues) * 100).toFixed(1)),
      projectCount: data.count,
      totalRevenue: data.revenues,
      totalProfit: data.profits,
    }),
  )

  // 月度趋势（模拟6个月数据）
  const totalRevenue = projects.reduce((s, p) => s + p.contractAmount, 0)
  const totalCost = projects.reduce((s, p) => s + p.actualCost, 0)
  const monthlyTrend = [
    { month: '2026-01', revenue: Math.round(totalRevenue * 0.12), cost: Math.round(totalCost * 0.11), profit: 0 },
    { month: '2026-02', revenue: Math.round(totalRevenue * 0.15), cost: Math.round(totalCost * 0.14), profit: 0 },
    { month: '2026-03', revenue: Math.round(totalRevenue * 0.18), cost: Math.round(totalCost * 0.17), profit: 0 },
    { month: '2026-04', revenue: Math.round(totalRevenue * 0.20), cost: Math.round(totalCost * 0.19), profit: 0 },
    { month: '2026-05', revenue: Math.round(totalRevenue * 0.18), cost: Math.round(totalCost * 0.20), profit: 0 },
    { month: '2026-06', revenue: Math.round(totalRevenue * 0.17), cost: Math.round(totalCost * 0.19), profit: 0 },
  ].map((m) => ({ ...m, profit: m.revenue - m.cost }))

  return {
    totalProjects,
    highRiskCount,
    totalOverBudget,
    unclosedRisks,
    topDangerProjects,
    serviceTypeProfits,
    monthlyTrend,
  }
}
