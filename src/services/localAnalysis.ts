/**
 * 本地业务逻辑 - 从后端 api/services/ 移植的纯函数
 * 不依赖 Express，不依赖 AI API，纯数据操作
 */
import type {
  Project, RiskAnalysis, RiskItem, Issue, AttributionItem, RemediationAction,
  FeedbackItem, MaterialCheck, Case, ProjectDetail, HealthScore,
  CaseInference, ProfitAnalysis, Report, ReportSection, CEOOverview, ServiceTypeProfit,
} from '@/types'
import { projects } from '@/data/projects'
import { feedbacks } from '@/data/feedbacks'
import { materials } from '@/data/materials'
import { cases } from '@/data/cases'

// ===== 数据查询 =====

export function getAllProjects(): Project[] {
  return projects
}

export function getProjectById(id: string): Project | undefined {
  return projects.find((p) => p.id === id || p.code === id)
}

export function searchProjects(query: string): Project[] {
  const q = query.toLowerCase()
  return projects.filter(
    (p) =>
      p.id.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      p.clientType.toLowerCase().includes(q) ||
      p.phase.toLowerCase().includes(q),
  )
}

function getProjectFeedbacks(projectId: string): FeedbackItem[] {
  return feedbacks.filter((f) => f.projectId === projectId)
}

function getProjectMaterials(projectId: string): MaterialCheck[] {
  return materials.filter((m) => m.projectId === projectId)
}

function getMissingMaterials(projectId: string): MaterialCheck[] {
  return materials.filter((m) => m.projectId === projectId && !m.isComplete)
}

function getSimilarCases(project: Project): Case[] {
  const clientTypeMap: Record<string, string> = {
    '园区服务公司': 'C05',
    '科技服务公司': 'C01',
    '高校服务项目组': 'C06',
    '软件实施团队': 'C04',
    '检测服务机构': 'C03',
    '咨询交付团队': 'C02',
  }

  const relatedCaseId = clientTypeMap[project.clientType]
  const sortedCases = [...cases].sort((a, b) => {
    if (a.id === relatedCaseId) return -1
    if (b.id === relatedCaseId) return 1
    return b.similarity - a.similarity
  })

  if (project.riskLevel === 'high') {
    return sortedCases.slice(0, 4)
  }
  return sortedCases.slice(0, 3)
}

// ===== 风险分析（移植自 api/services/riskAgent.ts） =====

function calcRiskLevel(usage: number): 'high' | 'medium' | 'low' {
  if (usage > 100) return 'high'
  if (usage >= 80) return 'medium'
  return 'low'
}

function calcRiskScore(level: 'high' | 'medium' | 'low'): number {
  if (level === 'high') return 3
  if (level === 'medium') return 2
  return 1
}

function analyzeCostRisk(project: Project): RiskItem {
  const usage = Number(((project.actualCost / project.budget) * 100).toFixed(1))
  const level = calcRiskLevel(usage)

  let description = ''
  let suggestion = ''

  if (level === 'high') {
    description = `成本使用率${usage}%，已超出预算。已发生成本${project.actualCost}万元，预算${project.budget}万元，超支${project.actualCost - project.budget}万元。`
    suggestion = '优先人工复核成本超支原因，确认是否为合理变更或返工导致，并评估对利润的影响。'
  } else if (level === 'medium') {
    description = `成本使用率${usage}%，接近预算上限。已发生成本${project.actualCost}万元，预算${project.budget}万元，剩余${project.budget - project.actualCost}万元。`
    suggestion = '关注成本趋势，确认剩余预算能否覆盖后续工作，必要时启动成本变更流程。'
  } else {
    description = `成本使用率${usage}%，在可控范围内。已发生成本${project.actualCost}万元，预算${project.budget}万元。`
    suggestion = '继续保持成本管控，定期跟踪预算使用情况。'
  }

  const result: RiskItem = { score: calcRiskScore(level), level, usage, description, suggestion }

  if (level === 'high' || level === 'medium') {
    result.attributions = generateCostAttributions(project, level)
  }

  return result
}

function analyzeScheduleRisk(project: Project): RiskItem {
  const usage = Number(((project.elapsedDays / project.plannedDays) * 100).toFixed(1))
  const level = calcRiskLevel(usage)

  let description = ''
  let suggestion = ''

  if (level === 'high') {
    description = `周期使用率${usage}%，已超出计划周期。已用${project.elapsedDays}天，计划${project.plannedDays}天，超出${project.elapsedDays - project.plannedDays}天。`
    suggestion = '立即评估延期原因，与客户沟通调整交付计划，并确认是否需要变更合同周期。'
  } else if (level === 'medium') {
    description = `周期使用率${usage}%，接近计划周期上限。已用${project.elapsedDays}天，计划${project.plannedDays}天，剩余${project.plannedDays - project.elapsedDays}天。`
    suggestion = '加快执行进度，评估剩余工作能否在计划周期内完成，提前与客户沟通可能的延期风险。'
  } else {
    description = `周期使用率${usage}%，进度正常。已用${project.elapsedDays}天，计划${project.plannedDays}天。`
    suggestion = '按计划推进，持续监控进度。'
  }

  return { score: calcRiskScore(level), level, usage, description, suggestion }
}

function analyzeAcceptanceRisk(project: Project): RiskItem {
  const hasQualityIssue = project.qualityIssues >= 3
  const hasSatisfactionIssue = project.satisfaction < 3.8
  const baseLevel = project.acceptanceRisk

  let level: 'high' | 'medium' | 'low' = baseLevel

  if (baseLevel === 'high' || (hasQualityIssue && hasSatisfactionIssue)) {
    level = 'high'
  } else if (baseLevel === 'medium' || hasQualityIssue || hasSatisfactionIssue) {
    level = 'medium'
  }

  const usage = level === 'high' ? 100 : level === 'medium' ? 70 : 40

  let description = ''
  let suggestion = ''

  if (level === 'high') {
    const reasons: string[] = []
    if (baseLevel === 'high') reasons.push('验收风险字段标记为高')
    if (hasQualityIssue) reasons.push(`质量问题数${project.qualityIssues}项（≥3）`)
    if (hasSatisfactionIssue) reasons.push(`客户满意度${project.satisfaction}（<3.8）`)
    description = `验收风险高。原因：${reasons.join('；')}。`
    suggestion = '优先复核验收材料完整性和版本一致性，安排与客户的验收沟通会议，逐项确认交付物。'
  } else if (level === 'medium') {
    const reasons: string[] = []
    if (baseLevel === 'medium') reasons.push('验收风险字段标记为中')
    if (hasQualityIssue) reasons.push(`质量问题数${project.qualityIssues}项（≥3）`)
    if (hasSatisfactionIssue) reasons.push(`客户满意度${project.satisfaction}（<3.8）`)
    description = `验收风险中等。原因：${reasons.join('；')}。`
    suggestion = '关注验收材料准备情况，提前与客户确认验收标准和流程。'
  } else {
    description = `验收风险较低。质量问题数${project.qualityIssues}项，客户满意度${project.satisfaction}。`
    suggestion = '按正常流程推进验收，确保材料齐全。'
  }

  return { score: calcRiskScore(level), level, usage, description, suggestion }
}

export function analyzeRisk(project: Project): RiskAnalysis {
  const costRisk = analyzeCostRisk(project)
  const scheduleRisk = analyzeScheduleRisk(project)
  const acceptanceRisk = analyzeAcceptanceRisk(project)

  const totalScore = costRisk.score + scheduleRisk.score + acceptanceRisk.score

  let overallLevel: 'high' | 'medium' | 'low'
  if (totalScore >= 7) {
    overallLevel = 'high'
  } else if (totalScore >= 4) {
    overallLevel = 'medium'
  } else {
    overallLevel = 'low'
  }

  return {
    costRisk,
    scheduleRisk,
    acceptanceRisk,
    overallLevel,
    overallScore: totalScore,
  }
}

// ===== 成本归因（移植自 api/services/riskAgent.ts） =====

export function generateCostAttributions(project: Project, _level: 'high' | 'medium'): AttributionItem[] {
  const overAmount = Math.max(0, project.actualCost - project.budget)
  if (overAmount <= 0 && _level === 'medium') {
    const riskAmount = project.budget * 0.1
    return [
      { factor: '返工成本', ratio: 0.25, amount: Number((riskAmount * 0.25).toFixed(1)) },
      { factor: '外包超支', ratio: 0.20, amount: Number((riskAmount * 0.20).toFixed(1)) },
      { factor: '差旅超支', ratio: 0.15, amount: Number((riskAmount * 0.15).toFixed(1)) },
      { factor: '人天超支', ratio: 0.40, amount: Number((riskAmount * 0.40).toFixed(1)) },
    ]
  }

  const attributions: AttributionItem[] = []
  let remainingRatio = 1.0

  if (project.qualityIssues > 0) {
    const reworkRatio = Math.min(0.25, project.qualityIssues * 0.05 + 0.10)
    attributions.push({
      factor: '返工成本',
      ratio: Number(reworkRatio.toFixed(2)),
      amount: Number((overAmount * reworkRatio).toFixed(1)),
    })
    remainingRatio -= reworkRatio
  }

  const isProductDelivery = project.clientType === '软件实施团队' || project.clientType === '检测服务机构'
  if (isProductDelivery) {
    const outsourceRatio = Number((remainingRatio * 0.35).toFixed(2))
    attributions.push({
      factor: '外包超支',
      ratio: outsourceRatio,
      amount: Number((overAmount * outsourceRatio).toFixed(1)),
    })
    remainingRatio -= outsourceRatio
  }

  const isConsulting = project.clientType === '咨询交付团队' || project.clientType === '高校服务项目组'
  if (isConsulting) {
    const travelRatio = Number((remainingRatio * 0.25).toFixed(2))
    attributions.push({
      factor: '差旅超支',
      ratio: travelRatio,
      amount: Number((overAmount * travelRatio).toFixed(1)),
    })
    remainingRatio -= travelRatio
  }

  if (remainingRatio > 0.01) {
    attributions.push({
      factor: '人天超支',
      ratio: Number(remainingRatio.toFixed(2)),
      amount: Number((overAmount * remainingRatio).toFixed(1)),
    })
  }

  return attributions
}

// ===== 整改建议（移植自 api/services/riskAgent.ts） =====

export function generateRemediations(project: Project, riskAnalysis: RiskAnalysis): RemediationAction[] {
  const remediations: RemediationAction[] = []
  let counter = 0

  if (riskAnalysis.costRisk.level === 'high') {
    const overAmount = project.actualCost - project.budget

    counter++
    remediations.push({
      id: `REM-${project.code}-${counter}`,
      title: '减少返工次数',
      description: `针对${project.qualityIssues}项质量问题，建立质量门禁，减少返工导致的成本浪费。`,
      estimatedSaving: Number((overAmount * 0.25).toFixed(1)),
      difficulty: 'medium',
      timeline: '1-2个月',
      priority: 'high',
    })

    counter++
    remediations.push({
      id: `REM-${project.code}-${counter}`,
      title: '优化外包采购',
      description: '重新评估外包供应商报价，对比市场价格，优化采购流程降低外包成本。',
      estimatedSaving: Number((overAmount * 0.20).toFixed(1)),
      difficulty: 'medium',
      timeline: '2-3个月',
      priority: 'high',
    })

    counter++
    remediations.push({
      id: `REM-${project.code}-${counter}`,
      title: '控制人天投入',
      description: '审核项目人天投入，识别低效环节，优化人员配置减少不必要的人天消耗。',
      estimatedSaving: Number((overAmount * 0.15).toFixed(1)),
      difficulty: 'easy',
      timeline: '2-4周',
      priority: 'medium',
    })
  } else if (riskAnalysis.costRisk.level === 'medium') {
    counter++
    remediations.push({
      id: `REM-${project.code}-${counter}`,
      title: '加强成本监控',
      description: '建立周度成本跟踪机制，及时发现偏差并纠正。',
      estimatedSaving: Number((project.budget * 0.05).toFixed(1)),
      difficulty: 'easy',
      timeline: '1-2周',
      priority: 'medium',
    })
  }

  if (riskAnalysis.scheduleRisk.level === 'high') {
    const dailyCost = project.actualCost / project.elapsedDays
    counter++
    remediations.push({
      id: `REM-${project.code}-${counter}`,
      title: '并行推进关键路径',
      description: `识别关键路径任务，安排并行执行，预计追回${Math.ceil((project.elapsedDays - project.plannedDays) * 0.3)}天延期。`,
      estimatedSaving: Number((dailyCost * Math.ceil((project.elapsedDays - project.plannedDays) * 0.3)).toFixed(1)),
      difficulty: 'hard',
      timeline: '1-2个月',
      priority: 'high',
    })

    counter++
    remediations.push({
      id: `REM-${project.code}-${counter}`,
      title: '与客户协商里程碑调整',
      description: '与客户沟通，调整非关键里程碑时间，缓解交付压力。',
      estimatedSaving: Number((dailyCost * 5).toFixed(1)),
      difficulty: 'medium',
      timeline: '2-4周',
      priority: 'medium',
    })
  }

  if (riskAnalysis.acceptanceRisk.level === 'high') {
    counter++
    remediations.push({
      id: `REM-${project.code}-${counter}`,
      title: '提前准备验收材料',
      description: '提前整理验收所需文档和交付物，确保版本一致性和完整性，避免延期验收。',
      estimatedSaving: Number((project.contractAmount * 0.02).toFixed(1)),
      difficulty: 'easy',
      timeline: '1-2周',
      priority: 'high',
    })

    counter++
    remediations.push({
      id: `REM-${project.code}-${counter}`,
      title: '安排验收预沟通',
      description: '与客户提前沟通验收标准和流程，对齐预期，降低验收不通过风险。',
      estimatedSaving: Number((project.contractAmount * 0.03).toFixed(1)),
      difficulty: 'easy',
      timeline: '1周',
      priority: 'high',
    })
  }

  if (project.qualityIssues >= 3) {
    counter++
    remediations.push({
      id: `REM-${project.code}-${counter}`,
      title: '建立质量门禁机制',
      description: `针对${project.qualityIssues}项质量问题，建立交付前质量检查清单，逐项确认后才能提交验收。`,
      estimatedSaving: Number((project.actualCost * 0.05).toFixed(1)),
      difficulty: 'medium',
      timeline: '2-4周',
      priority: 'high',
    })
  }

  return remediations
}

// ===== 问题生成（移植自 api/services/riskAgent.ts） =====

export function generateIssues(project: Project, riskAnalysis: RiskAnalysis): Issue[] {
  const issues: Issue[] = []
  let issueCounter = 0
  const remediations = generateRemediations(project, riskAnalysis)

  if (riskAnalysis.costRisk.level === 'high') {
    issueCounter++
    const costRemediations = remediations.filter(r => r.title.includes('返工') || r.title.includes('外包') || r.title.includes('人天') || r.title.includes('成本'))
    issues.push({
      id: `ISS-${project.code}-${issueCounter}`,
      title: '成本超支风险',
      description: `项目成本使用率${riskAnalysis.costRisk.usage}%，已超出预算。需要确认超支原因及对利润的影响。`,
      priority: 'high',
      suggestion: '优先人工复核成本超支原因，确认是否为合理变更。如为返工导致，需评估对项目利润的影响并制定成本控制措施。',
      attributions: riskAnalysis.costRisk.attributions,
      remediations: costRemediations,
    })
  } else if (riskAnalysis.costRisk.level === 'medium') {
    issueCounter++
    const costRemediations = remediations.filter(r => r.title.includes('成本'))
    issues.push({
      id: `ISS-${project.code}-${issueCounter}`,
      title: '成本接近预算',
      description: `项目成本使用率${riskAnalysis.costRisk.usage}%，接近预算上限。`,
      priority: 'medium',
      suggestion: '关注成本趋势，评估剩余预算能否覆盖后续工作，必要时启动成本变更流程。',
      attributions: riskAnalysis.costRisk.attributions,
      remediations: costRemediations,
    })
  }

  if (riskAnalysis.scheduleRisk.level === 'high') {
    issueCounter++
    const scheduleRemediations = remediations.filter(r => r.title.includes('关键路径') || r.title.includes('里程碑'))
    issues.push({
      id: `ISS-${project.code}-${issueCounter}`,
      title: '项目延期风险',
      description: `周期使用率${riskAnalysis.scheduleRisk.usage}%，已超出计划周期。`,
      priority: 'high',
      suggestion: '立即评估延期原因，与客户沟通调整交付计划，确认是否需要变更合同周期。',
      remediations: scheduleRemediations,
    })
  } else if (riskAnalysis.scheduleRisk.level === 'medium') {
    issueCounter++
    issues.push({
      id: `ISS-${project.code}-${issueCounter}`,
      title: '周期接近上限',
      description: `周期使用率${riskAnalysis.scheduleRisk.usage}%，接近计划周期上限。`,
      priority: 'medium',
      suggestion: '加快执行进度，评估剩余工作能否在计划周期内完成。',
    })
  }

  if (riskAnalysis.acceptanceRisk.level === 'high') {
    issueCounter++
    const acceptanceRemediations = remediations.filter(r => r.title.includes('验收'))
    issues.push({
      id: `ISS-${project.code}-${issueCounter}`,
      title: '验收风险高',
      description: riskAnalysis.acceptanceRisk.description,
      priority: 'high',
      suggestion: '优先复核验收材料完整性和版本一致性，安排与客户的验收沟通会议。',
      remediations: acceptanceRemediations,
    })
  }

  if (project.qualityIssues >= 3) {
    issueCounter++
    const qualityRemediations = remediations.filter(r => r.title.includes('质量'))
    issues.push({
      id: `ISS-${project.code}-${issueCounter}`,
      title: '质量问题较多',
      description: `质量问题数${project.qualityIssues}项，超过阈值（≥3），交付质量可能需要人工介入。`,
      priority: project.qualityIssues >= 5 ? 'high' : 'medium',
      suggestion: '对质量问题逐项分析根因，制定整改计划，并在后续交付中加强质量检查。',
      remediations: qualityRemediations,
    })
  }

  if (project.satisfaction < 3.8) {
    issueCounter++
    issues.push({
      id: `ISS-${project.code}-${issueCounter}`,
      title: '客户满意度偏低',
      description: `客户满意度${project.satisfaction}，低于阈值（<3.8），需关注客户关系维护。`,
      priority: project.satisfaction < 3.5 ? 'high' : 'medium',
      suggestion: '主动与客户沟通，了解不满意的具体原因，制定改善计划。',
    })
  }

  return issues
}

// ===== 建议生成（移植自 api/services/riskAgent.ts） =====

export function generateSuggestions(project: Project, riskAnalysis: RiskAnalysis, missingCount: number): string[] {
  const suggestions: string[] = []

  if (riskAnalysis.overallLevel === 'high') {
    suggestions.push('该项目综合风险等级为高，建议项目经理优先介入，逐项确认风险原因并制定应对措施。')
  }

  if (riskAnalysis.costRisk.level === 'high') {
    suggestions.push('成本已超预算，需确认超支是否为合理变更，评估对项目利润的影响。')
  }

  if (riskAnalysis.scheduleRisk.level === 'high' || riskAnalysis.scheduleRisk.level === 'medium') {
    suggestions.push('周期接近或超出计划，建议与客户沟通交付计划调整，并评估是否需要变更合同。')
  }

  if (riskAnalysis.acceptanceRisk.level === 'high') {
    suggestions.push('验收风险高，建议优先检查验收材料版本一致性和完整性，安排验收沟通会议。')
  }

  if (missingCount > 0) {
    suggestions.push(`缺失${missingCount}项材料，建议尽快补充，避免影响验收和交付。`)
  }

  if (project.qualityIssues >= 3) {
    suggestions.push('质量问题较多，建议加强交付质量检查，对已发现问题逐项整改。')
  }

  if (project.satisfaction < 3.8) {
    suggestions.push('客户满意度偏低，建议主动沟通了解原因，制定客户关系改善计划。')
  }

  if (suggestions.length === 0) {
    suggestions.push('项目整体运行正常，建议继续保持当前管控力度，定期跟踪关键指标。')
  }

  suggestions.push('以上建议为初步判断，涉及成本、风险、验收和合规的结论必须人工复核确认。')

  return suggestions
}

// ===== 健康评分（移植自 api/services/searchAgent.ts） =====

export function calcHealthScore(project: Project, riskAnalysis: { overallScore: number }): HealthScore {
  const costUsage = (project.actualCost / project.budget) * 100
  const scheduleUsage = (project.elapsedDays / project.plannedDays) * 100

  const cost = Math.max(0, Math.round(100 - Math.max(0, costUsage - 80) * 2.5))
  const schedule = Math.max(0, Math.round(100 - Math.max(0, scheduleUsage - 80) * 2.5))
  const quality = Math.max(0, Math.round(100 - project.qualityIssues * 15))
  const acceptance = project.acceptanceRisk === 'high' ? 40 : project.acceptanceRisk === 'medium' ? 70 : 100
  const risk = Math.max(0, Math.round(100 - riskAnalysis.overallScore * 10))

  const overall = Math.round(cost * 0.25 + schedule * 0.25 + quality * 0.20 + acceptance * 0.15 + risk * 0.15)
  const grade: 'A' | 'B' | 'C' | 'D' = overall >= 85 ? 'A' : overall >= 70 ? 'B' : overall >= 50 ? 'C' : 'D'

  return { cost, schedule, quality, acceptance, risk, overall, grade }
}

// ===== 利润分析（移植自 api/services/searchAgent.ts） =====

export function calcProfitAnalysis(project: Project): ProfitAnalysis {
  const contractAmount = project.contractAmount
  const actualCost = project.actualCost
  const profit = contractAmount - actualCost
  const profitMargin = Number(((profit / contractAmount) * 100).toFixed(1))
  const budgetVariance = actualCost - project.budget

  const isCompleted = project.phase === '已完成'
  let costToComplete: number
  if (isCompleted) {
    costToComplete = actualCost
  } else {
    const costUsage = actualCost / project.budget
    const scheduleUsage = project.elapsedDays / project.plannedDays
    const projectedUsage = Math.max(costUsage, scheduleUsage)
    costToComplete = Number((project.budget * projectedUsage).toFixed(1))
  }

  const estimatedFinalProfit = Number((contractAmount - costToComplete).toFixed(1))

  return {
    contractAmount,
    actualCost,
    profit,
    profitMargin,
    budgetVariance,
    costToComplete,
    estimatedFinalProfit,
  }
}

// ===== 案例推演（移植自 api/services/searchAgent.ts） =====

export function getCaseInference(clientType: string): CaseInference {
  const sameTypeProjects = projects.filter((p) => p.clientType === clientType)

  const avgCycle = sameTypeProjects.length > 0
    ? Math.round(sameTypeProjects.reduce((sum, p) => sum + p.plannedDays, 0) / sameTypeProjects.length)
    : 60

  const budgets = sameTypeProjects.map((p) => p.budget)
  const avgBudget = {
    min: budgets.length > 0 ? Math.min(...budgets) : 0,
    max: budgets.length > 0 ? Math.max(...budgets) : 0,
    avg: budgets.length > 0 ? Math.round(budgets.reduce((s, b) => s + b, 0) / budgets.length) : 0,
  }

  const highRiskCount = sameTypeProjects.filter((p) => p.riskLevel === 'high').length
  const medRiskCount = sameTypeProjects.filter((p) => p.riskLevel === 'medium').length
  const total = sameTypeProjects.length || 1

  const topRisks: CaseInference['topRisks'] = [
    {
      risk: '成本超支',
      probability: Number((sameTypeProjects.filter((p) => p.actualCost > p.budget).length / total).toFixed(2)),
      impact: '项目利润率下降，可能影响公司整体经营指标',
    },
    {
      risk: '交付延期',
      probability: Number((sameTypeProjects.filter((p) => p.elapsedDays > p.plannedDays * 0.9).length / total).toFixed(2)),
      impact: '客户满意度下降，可能触发合同违约条款',
    },
    {
      risk: '验收不通过',
      probability: Number((sameTypeProjects.filter((p) => p.acceptanceRisk === 'high').length / total).toFixed(2)),
      impact: '需要返工整改，增加额外成本和周期',
    },
  ]

  const clientTypeCaseMap: Record<string, string> = {
    '园区服务公司': 'C05',
    '科技服务公司': 'C01',
    '高校服务项目组': 'C06',
    '软件实施团队': 'C04',
    '检测服务机构': 'C03',
    '咨询交付团队': 'C02',
  }

  const relatedCase = cases.find((c) => c.id === clientTypeCaseMap[clientType])
  const startupAdvice: string[] = []
  if (relatedCase) {
    startupAdvice.push(relatedCase.keyTakeaway)
  }
  startupAdvice.push(`建议项目周期控制在${avgCycle}天左右`)
  startupAdvice.push(`预算建议在${avgBudget.min}-${avgBudget.max}万元区间`)
  if (highRiskCount > 0) {
    startupAdvice.push(`同类项目高风险比例${Math.round((highRiskCount / total) * 100)}%，需重点关注成本和进度管控`)
  }
  if (medRiskCount > 0) {
    startupAdvice.push(`同类项目中等风险比例${Math.round((medRiskCount / total) * 100)}%，建议设置阶段性检查点`)
  }

  const referenceCases = cases
    .filter((c) => c.id === clientTypeCaseMap[clientType] || c.similarity >= 0.75)
    .map((c) => c.projectCode)

  return {
    clientType,
    avgCycle,
    avgBudget,
    topRisks,
    startupAdvice,
    referenceCases,
  }
}

// ===== 项目详情（移植自 api/services/searchAgent.ts） =====

export function getProjectDetail(id: string): ProjectDetail | null {
  const project = getProjectById(id)
  if (!project) return null

  const clientFeedback = getProjectFeedbacks(project.id)
  const missingMaterials = getMissingMaterials(project.id)
  const similarCases = getSimilarCases(project)
  const riskAnalysis = analyzeRisk(project)
  const issues = generateIssues(project, riskAnalysis)
  const suggestions = generateSuggestions(project, riskAnalysis, missingMaterials.length)
  const healthScore = calcHealthScore(project, riskAnalysis)
  const caseInference = getCaseInference(project.clientType)
  const profitAnalysis = calcProfitAnalysis(project)

  return {
    ...project,
    healthScore,
    clientFeedback,
    missingMaterials,
    similarCases,
    riskAnalysis,
    issues,
    suggestions,
    caseInference,
    profitAnalysis,
  }
}

// ===== 关键词搜索（移植自 api/services/searchAgent.ts） =====

export function searchByKeyword(keyword: string): ProjectDetail[] {
  const matchedProjects = searchProjects(keyword)
  return matchedProjects.map((p) => getProjectDetail(p.id)!).filter(Boolean)
}

// ===== CEO驾驶舱（移植自 api/services/ceoAgent.ts） =====

export function getCEOOverview(): CEOOverview {
  const allProjects = getAllProjects()

  const totalProjects = allProjects.length
  const highRiskCount = allProjects.filter((p) => p.riskLevel === 'high').length

  const totalOverBudget = allProjects.reduce((sum, p) => {
    const over = p.actualCost - p.budget
    return sum + Math.max(0, over)
  }, 0)

  const unclosedRisks = allProjects.reduce((sum, p) => {
    if (p.riskLevel === 'high') return sum + 3
    if (p.riskLevel === 'medium') return sum + 1
    return sum
  }, 0)

  const projectHealthMap = allProjects.map((p) => {
    const riskAnalysis = analyzeRisk(p)
    const healthScore = calcHealthScore(p, riskAnalysis)
    const overBudget = Math.max(0, p.actualCost - p.budget)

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

  const clientTypeMap = new Map<string, { revenues: number; profits: number; count: number }>()
  for (const p of allProjects) {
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

  const totalRevenue = allProjects.reduce((s, p) => s + p.contractAmount, 0)
  const totalCost = allProjects.reduce((s, p) => s + p.actualCost, 0)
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

// ===== 报告生成（移植自 api/services/reportAgent.ts） =====

function generateOverviewSection(project: Project): ReportSection {
  const costUsage = ((project.actualCost / project.budget) * 100).toFixed(1)
  const scheduleUsage = ((project.elapsedDays / project.plannedDays) * 100).toFixed(1)

  const content = `## 项目基本信息

- **项目编号**：${project.code}
- **项目名称**：${project.name}
- **客户类型**：${project.clientType}
- **交付类型**：${project.phase === '已完成' ? '已交付' : project.phase}
- **项目周期**：${project.startDate} ~ ${project.endDate}（计划${project.plannedDays}天，已用${project.elapsedDays}天）
- **预算与成本**：预算${project.budget}万元，已发生${project.actualCost}万元，成本使用率${costUsage}%
- **质量与满意度**：质量问题${project.qualityIssues}项，客户满意度${project.satisfaction}

## 进度概况

周期使用率${scheduleUsage}%，${Number(scheduleUsage) > 90 ? '接近或超出计划周期，需关注延期风险' : '进度在可控范围内'}。成本使用率${costUsage}%，${Number(costUsage) > 90 ? '接近或超出预算，需关注成本风险' : '成本在可控范围内'}。

> ⚠️ 以上数据为系统自动计算，具体原因需项目经理确认。`

  return { title: '项目概况', content, type: 'overview' }
}

function generateRiskSection(project: Project, detail: ProjectDetail): ReportSection {
  const ra = detail.riskAnalysis

  const content = `## 风险评估结果

**综合风险等级：${ra.overallLevel === 'high' ? '🔴 高' : ra.overallLevel === 'medium' ? '🟡 中' : '🟢 低'}**（评分：${ra.overallScore}/9）

### 成本风险（${ra.costRisk.level === 'high' ? '高' : ra.costRisk.level === 'medium' ? '中' : '低'}）
${ra.costRisk.description}

**建议**：${ra.costRisk.suggestion}

### 周期风险（${ra.scheduleRisk.level === 'high' ? '高' : ra.scheduleRisk.level === 'medium' ? '中' : '低'}）
${ra.scheduleRisk.description}

**建议**：${ra.scheduleRisk.suggestion}

### 验收风险（${ra.acceptanceRisk.level === 'high' ? '高' : ra.acceptanceRisk.level === 'medium' ? '中' : '低'}）
${ra.acceptanceRisk.description}

**建议**：${ra.acceptanceRisk.suggestion}

### 风险判断口径说明
- 成本使用率 > 100% 为高风险，80%-100% 为中风险，< 80% 为低风险
- 周期使用率 > 100% 为高风险，80%-100% 为中风险，< 80% 为低风险
- 验收风险综合判断：验收风险字段 + 质量问题数≥3 或 客户满意度<3.8

> ⚠️ 数据判断只能说明风险优先级，不能直接判定项目责任。成本超预算可能来自合理变更，也可能来自返工，需要项目经理确认。`

  return { title: '风险分析', content, type: 'risk' }
}

function generateFeedbackSection(detail: ProjectDetail): ReportSection {
  if (detail.clientFeedback.length === 0) {
    return { title: '客户反馈', content: '暂无客户反馈记录。', type: 'feedback' }
  }

  const positiveCount = detail.clientFeedback.filter((f) => f.sentiment === 'positive').length
  const negativeCount = detail.clientFeedback.filter((f) => f.sentiment === 'negative').length
  const neutralCount = detail.clientFeedback.filter((f) => f.sentiment === 'neutral').length

  let content = `## 客户反馈汇总

共${detail.clientFeedback.length}条反馈，其中正面${positiveCount}条，负面${negativeCount}条，中性${neutralCount}条。

### 反馈明细

`

  for (const fb of detail.clientFeedback) {
    const sentimentTag = fb.sentiment === 'positive' ? '✅ 正面' : fb.sentiment === 'negative' ? '❌ 负面' : '➖ 中性'
    content += `- **${sentimentTag}** [${fb.source}] ${fb.content}（${fb.date}）\n`
  }

  if (negativeCount > 0) {
    content += `\n### 负面反馈关注点\n\n`
    const negativeFeedbacks = detail.clientFeedback.filter((f) => f.sentiment === 'negative')
    for (const nf of negativeFeedbacks) {
      content += `- ${nf.content}\n`
    }
    content += `\n> ⚠️ 负面反馈需重点关注，建议项目经理主动沟通并制定改善计划。客户原话可作为证据，但对外报告要改写得更稳妥。`
  }

  return { title: '客户反馈', content, type: 'feedback' }
}

function generateMaterialsSection(detail: ProjectDetail): ReportSection {
  const allMaterials = detail.missingMaterials
  const missingCount = allMaterials.length

  if (missingCount === 0) {
    return { title: '缺失材料', content: '所有材料已齐全，无缺失项。', type: 'materials' }
  }

  let content = `## 材料检查结果

缺失${missingCount}项材料，可能影响验收和交付。

### 缺失材料清单

`

  for (const mat of allMaterials) {
    content += `- ❌ **${mat.name}**（${mat.category}）\n`
  }

  content += `\n### 建议\n\n`
  content += `1. 尽快补充上述缺失材料，确保验收材料版本一致性。\n`
  content += `2. 缺失材料期间，相关结论只能作为初步判断，不能作为最终依据。\n`
  content += `3. 检查材料时不仅关注文件名，还需确认版本号和日期。\n`

  content += `\n> ⚠️ 缺材料时，正确做法是提示缺失，不是补写看似完整的结论。`

  return { title: '缺失材料', content, type: 'materials' }
}

function generateSuggestionsSection(detail: ProjectDetail): ReportSection {
  let content = `## 建议行动\n\n`

  if (detail.issues.length > 0) {
    content += `### 识别的问题\n\n`
    for (const issue of detail.issues) {
      const priorityTag = issue.priority === 'high' ? '🔴 高' : issue.priority === 'medium' ? '🟡 中' : '🟢 低'
      content += `**${priorityTag} | ${issue.title}**\n\n`
      content += `${issue.description}\n\n`
      content += `建议：${issue.suggestion}\n\n`
    }
  }

  content += `### 综合建议\n\n`
  for (let i = 0; i < detail.suggestions.length; i++) {
    content += `${i + 1}. ${detail.suggestions[i]}\n`
  }

  if (detail.similarCases.length > 0) {
    content += `\n### 历史案例参考\n\n`
    for (const c of detail.similarCases) {
      content += `- **${c.projectName}**（相似度${(c.similarity * 100).toFixed(0)}%）：${c.keyTakeaway}\n`
    }
  }

  content += `\n---\n\n> ⚠️ **人工复核提醒**：涉及成本、风险、验收和合规的结论必须人工复核。AI报告不能直接对外，报告初稿必须人工复核后才能对外使用。`

  return { title: '建议行动', content, type: 'suggestions' }
}

export function generateProjectReport(projectId: string): Report | null {
  const detail = getProjectDetail(projectId)
  if (!detail) return null

  const sections: ReportSection[] = [
    generateOverviewSection(detail),
    generateRiskSection(detail, detail),
    generateFeedbackSection(detail),
    generateMaterialsSection(detail),
    generateSuggestionsSection(detail),
  ]

  return {
    id: `RPT-${detail.code}-${Date.now()}`,
    projectId: detail.id,
    generatedAt: new Date().toISOString(),
    sections,
  }
}
