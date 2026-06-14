import type { Project, ProjectDetail, Report, ReportSection } from '../../shared/types.js'
import { getProjectDetail, getAllProjects } from './searchAgent.js'
import { analyzeRisk } from './riskAgent.js'
import { callMimo, isMimoConfigured } from './mimoClient.js'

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

export function generateBatchReport(): Report[] {
  const allProjects = getAllProjects()
  return allProjects
    .filter((p) => p.riskLevel === 'high' || p.riskLevel === 'medium')
    .map((p) => generateProjectReport(p.id)!)
    .filter(Boolean)
}

// AI增强报告生成
export async function generateAIReport(projectId: string): Promise<Report | null> {
  const detail = getProjectDetail(projectId)
  if (!detail) return null

  const baseReport = generateProjectReport(projectId)
  if (!baseReport) return null

  if (!isMimoConfigured()) return baseReport

  try {
    const enhancedSections: ReportSection[] = []

    for (const section of baseReport.sections) {
      const response = await callMimo([
        {
          role: 'system',
          content: '你是项目经营诊断报告撰写专家。请根据提供的数据，用专业、简洁的中文重写报告章节。保留关键数据，增加分析深度，确保结论有据可依。标注需要人工复核的内容。'
        },
        {
          role: 'user',
          content: `请重写以下报告章节"${section.title}"：\n\n${section.content}\n\n要求：1.保留关键数据 2.增加分析深度 3.结论有据可依 4.标注人工复核点`
        }
      ], { temperature: 0.5, maxTokens: 3000 })

      enhancedSections.push({
        title: section.title,
        content: response.content,
        type: section.type,
      })
    }

    return {
      ...baseReport,
      sections: enhancedSections,
    }
  } catch (error) {
    console.error('AI report enhancement failed, using base report:', error)
    return baseReport
  }
}
