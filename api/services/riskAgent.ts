import type { Project, RiskAnalysis, RiskItem, Issue, AttributionItem, RemediationAction } from '../../shared/types.js'
import { callMimo, isMimoConfigured } from './mimoClient.js'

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

  // 归因分析：仅对超支或接近预算的项目生成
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

function generateCostAttributions(project: Project, _level: 'high' | 'medium'): AttributionItem[] {
  const overAmount = Math.max(0, project.actualCost - project.budget)
  if (overAmount <= 0 && _level === 'medium') {
    // 接近预算但未超支，归因基于风险预判
    const riskAmount = project.budget * 0.1 // 预估10%风险敞口
    return [
      { factor: '返工成本', ratio: 0.25, amount: Number((riskAmount * 0.25).toFixed(1)) },
      { factor: '外包超支', ratio: 0.20, amount: Number((riskAmount * 0.20).toFixed(1)) },
      { factor: '差旅超支', ratio: 0.15, amount: Number((riskAmount * 0.15).toFixed(1)) },
      { factor: '人天超支', ratio: 0.40, amount: Number((riskAmount * 0.40).toFixed(1)) },
    ]
  }

  const attributions: AttributionItem[] = []
  let remainingRatio = 1.0

  // 返工成本：根据质量问题数推算，每个质量问题约占超支的15-25%
  if (project.qualityIssues > 0) {
    const reworkRatio = Math.min(0.25, project.qualityIssues * 0.05 + 0.10)
    attributions.push({
      factor: '返工成本',
      ratio: Number(reworkRatio.toFixed(2)),
      amount: Number((overAmount * reworkRatio).toFixed(1)),
    })
    remainingRatio -= reworkRatio
  }

  // 外包超支：根据项目类型推算，产品交付类约占30%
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

  // 差旅超支：咨询交付类约占20%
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

  // 人天超支：剩余部分归为人天超支
  if (remainingRatio > 0.01) {
    attributions.push({
      factor: '人天超支',
      ratio: Number(remainingRatio.toFixed(2)),
      amount: Number((overAmount * remainingRatio).toFixed(1)),
    })
  }

  return attributions
}

function generateRemediations(project: Project, riskAnalysis: RiskAnalysis): RemediationAction[] {
  const remediations: RemediationAction[] = []
  let counter = 0

  // 成本超支整改建议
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

  // 周期延期整改建议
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

  // 验收风险整改建议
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

  // 质量问题整改建议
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

// AI增强风险归因
export async function generateAIAttributions(
  project: Project,
  riskAnalysis: RiskAnalysis
): Promise<AttributionItem[]> {
  if (!isMimoConfigured()) return generateCostAttributions(project, riskAnalysis.costRisk.level as 'high' | 'medium')

  try {
    const response = await callMimo([
      {
        role: 'system',
        content: '你是项目经营分析专家。根据项目数据，分析成本超支的归因。请用JSON数组格式返回，每个元素包含factor(因素名)、ratio(占比0-1)、amount(金额万)。只返回JSON，不要其他文字。'
      },
      {
        role: 'user',
        content: `项目${project.code}成本超支分析：预算${project.budget}万，已发生${project.actualCost}万，超支${project.actualCost - project.budget}万。质量问题${project.qualityIssues}项，客户类型${project.clientType}。请分析超支归因。`
      }
    ], { temperature: 0.3 })

    const jsonMatch = response.content.match(/\[[\s\S]*\]/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
  } catch (error) {
    console.error('AI attribution failed, using fallback:', error)
  }

  return generateCostAttributions(project, riskAnalysis.costRisk.level as 'high' | 'medium')
}

// AI增强整改建议
export async function generateAIRemediations(
  project: Project,
  riskAnalysis: RiskAnalysis,
  issueType: string
): Promise<RemediationAction[]> {
  if (!isMimoConfigured()) return generateRemediations(project, riskAnalysis)

  try {
    const response = await callMimo([
      {
        role: 'system',
        content: '你是项目经营顾问。根据项目风险数据，生成2-3条具体整改建议。请用JSON数组格式返回，每个元素包含title(标题)、description(描述)、estimatedSaving(预计节省金额万)、difficulty(easy/medium/hard)、timeline(预计见效时间)、priority(high/medium/low)。只返回JSON。'
      },
      {
        role: 'user',
        content: `项目${project.code}存在"${issueType}"问题。预算${project.budget}万，已发生${project.actualCost}万，质量问题${project.qualityIssues}项，满意度${project.satisfaction}。请给出整改建议。`
      }
    ], { temperature: 0.4 })

    const jsonMatch = response.content.match(/\[[\s\S]*\]/)
    if (jsonMatch) {
      const items = JSON.parse(jsonMatch[0]) as RemediationAction[]
      return items.map((item, idx: number) => ({
        id: `REM-AI-${project.code}-${idx + 1}`,
        ...item
      }))
    }
  } catch (error) {
    console.error('AI remediation failed, using fallback:', error)
  }

  return generateRemediations(project, riskAnalysis)
}
