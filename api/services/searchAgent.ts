import type { Project, FeedbackItem, MaterialCheck, Case, ProjectDetail, HealthScore, CaseInference, ProfitAnalysis } from '../../shared/types.js'
import { analyzeRisk, generateIssues, generateSuggestions } from './riskAgent.js'
import { callMimo, isMimoConfigured } from './mimoClient.js'

import projectsData from '../data/projects.json' with { type: 'json' }
import feedbacksData from '../data/feedbacks.json' with { type: 'json' }
import materialsData from '../data/materials.json' with { type: 'json' }
import casesData from '../data/cases.json' with { type: 'json' }

const projects = projectsData as Project[]
const feedbacks = feedbacksData as FeedbackItem[]
const materials = materialsData as MaterialCheck[]
const cases = casesData as Case[]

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

export function getProjectFeedbacks(projectId: string): FeedbackItem[] {
  return feedbacks.filter((f) => f.projectId === projectId)
}

export function getProjectMaterials(projectId: string): MaterialCheck[] {
  return materials.filter((m) => m.projectId === projectId)
}

export function getMissingMaterials(projectId: string): MaterialCheck[] {
  return materials.filter((m) => m.projectId === projectId && !m.isComplete)
}

export function getSimilarCases(project: Project): Case[] {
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

export function calcProfitAnalysis(project: Project): ProfitAnalysis {
  const contractAmount = project.contractAmount
  const actualCost = project.actualCost
  const profit = contractAmount - actualCost
  const profitMargin = Number(((profit / contractAmount) * 100).toFixed(1))
  const budgetVariance = actualCost - project.budget

  // 预计完工成本：如果未完成，按当前使用率推算
  const isCompleted = project.phase === '已完成'
  let costToComplete: number
  if (isCompleted) {
    costToComplete = actualCost
  } else {
    const costUsage = actualCost / project.budget
    const scheduleUsage = project.elapsedDays / project.plannedDays
    // 如果成本使用率高于进度使用率，按成本使用率推算完工成本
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

  // 根据同类型项目的风险分布推算概率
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

  // 基于案例 keyTakeaway 生成启动建议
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

export function searchByKeyword(keyword: string): ProjectDetail[] {
  const matchedProjects = searchProjects(keyword)
  return matchedProjects.map((p) => getProjectDetail(p.id)!).filter(Boolean)
}

// AI增强搜索
export async function searchWithAI(query: string): Promise<{
  projects: ProjectDetail[]
  aiSummary: string
  aiSuggestions: string[]
}> {
  const matchedProjects = searchProjects(query)
  const details = matchedProjects.map(p => getProjectDetail(p.id)!).filter(Boolean)

  let aiSummary = ''
  let aiSuggestions: string[] = []

  if (isMimoConfigured() && details.length > 0) {
    try {
      const projectSummaries = details.map(p =>
        `${p.code} ${p.name}: 客户类型${p.clientType}, 阶段${p.phase}, 预算${p.budget}万, 已发生${p.actualCost}万, 风险${p.riskLevel}`
      ).join('\n')

      const response = await callMimo([
        {
          role: 'system',
          content: '你是项目经营分析专家。根据搜索到的项目数据，用简洁的中文总结搜索结果，并给出2-3条建议。回复格式：第一段是总结，然后每条建议以"建议："开头。'
        },
        {
          role: 'user',
          content: `用户搜索了"${query}"，找到以下项目：\n${projectSummaries}\n\n请总结搜索结果并给出建议。`
        }
      ], { temperature: 0.5 })

      const lines = response.content.split('\n').filter((l: string) => l.trim())
      aiSummary = lines[0] || ''
      aiSuggestions = lines.filter((l: string) => l.includes('建议')).map((l: string) => l.replace(/^建议[：:]\s*/, ''))
    } catch (error) {
      console.error('AI search enhancement failed:', error)
    }
  }

  return { projects: details, aiSummary, aiSuggestions }
}
