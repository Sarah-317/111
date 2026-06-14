import type { Project, FeedbackItem, MaterialCheck, Case, ProjectDetail, RiskAnalysis, RiskItem, Issue, HealthScore, ProfitAnalysis, CaseInference, Report, ReportSection, CEOOverview, ServiceTypeProfit, AttributionItem, RemediationAction } from '@/types';
import projectsRaw from '@/data/projects.json';
import feedbacksRaw from '@/data/feedbacks.json';
import materialsRaw from '@/data/materials.json';
import casesRaw from '@/data/cases.json';

const projects = projectsRaw as Project[];
const feedbacks = feedbacksRaw as FeedbackItem[];
const materials = materialsRaw as MaterialCheck[];
const cases = casesRaw as Case[];

// ===== 数据查询 =====
export function getLocalProjects(): Project[] { return projects; }

export function getLocalProjectById(id: string): Project | undefined {
  return projects.find(p => p.id === id || p.code === id);
}

export function searchLocalProjects(query: string): Project[] {
  const q = query.toLowerCase();
  return projects.filter(p =>
    p.id.toLowerCase().includes(q) ||
    p.code.toLowerCase().includes(q) ||
    p.name.toLowerCase().includes(q) ||
    p.clientType.toLowerCase().includes(q) ||
    p.phase.toLowerCase().includes(q)
  );
}

export function getLocalFeedbacks(projectId: string): FeedbackItem[] {
  return feedbacks.filter(f => f.projectId === projectId);
}

export function getLocalMissingMaterials(projectId: string): MaterialCheck[] {
  return materials.filter(m => m.projectId === projectId && !m.isComplete);
}

export function getLocalSimilarCases(project: Project): Case[] {
  const clientTypeMap: Record<string, string> = {
    '园区服务公司': 'C05', '科技服务公司': 'C01', '高校服务项目组': 'C06',
    '软件实施团队': 'C04', '检测服务机构': 'C03', '咨询交付团队': 'C02',
  };
  const relatedCaseId = clientTypeMap[project.clientType];
  const sorted = [...cases].sort((a, b) => {
    if (a.id === relatedCaseId) return -1;
    if (b.id === relatedCaseId) return 1;
    return b.similarity - a.similarity;
  });
  return project.riskLevel === 'high' ? sorted.slice(0, 4) : sorted.slice(0, 3);
}

// ===== 风险分析 =====
function analyzeCostRisk(project: Project): RiskItem {
  const usage = Number(((project.actualCost / project.budget) * 100).toFixed(1));
  const level = usage > 100 ? 'high' : usage >= 80 ? 'medium' : 'low';
  const score = level === 'high' ? 3 : level === 'medium' ? 2 : 1;
  const overBudget = project.actualCost > project.budget;
  const attributions: AttributionItem[] | undefined = overBudget ? generateCostAttributions(project) : undefined;
  return {
    score, level, usage,
    description: `成本使用率${usage}%，${overBudget ? '已超出预算' : usage >= 80 ? '接近预算上限' : '在预算范围内'}。已发生成本${project.actualCost}万元，预算${project.budget}万元${overBudget ? `，超支${project.actualCost - project.budget}万元` : ''}。`,
    suggestion: level === 'high' ? '优先人工复核成本超支原因，确认是否为合理变更或返工导致，并评估对利润的影响。'
      : level === 'medium' ? '关注成本趋势，评估是否有超支风险，提前预警。'
      : '成本控制良好，继续保持。',
    attributions,
  };
}

function analyzeScheduleRisk(project: Project): RiskItem {
  const usage = Number(((project.elapsedDays / project.plannedDays) * 100).toFixed(1));
  const level = usage > 100 ? 'high' : usage >= 80 ? 'medium' : 'low';
  const score = level === 'high' ? 3 : level === 'medium' ? 2 : 1;
  return {
    score, level, usage,
    description: `周期使用率${usage}%，${usage > 100 ? '已超出计划周期' : usage >= 80 ? '接近计划周期上限' : '在计划周期内'}。已用${project.elapsedDays}天，计划${project.plannedDays}天${usage > 100 ? `，超出${project.elapsedDays - project.plannedDays}天` : `，剩余${project.plannedDays - project.elapsedDays}天`}。`,
    suggestion: level === 'high' ? '加快执行进度，评估剩余工作能否在计划周期内完成，提前与客户沟通可能的延期风险。'
      : level === 'medium' ? '关注进度趋势，评估是否有延期风险。'
      : '进度控制良好，继续保持。',
  };
}

function analyzeAcceptanceRisk(project: Project): RiskItem {
  const isHigh = project.acceptanceRisk === 'high' || project.qualityIssues >= 3 || project.satisfaction < 3.8;
  const isMedium = project.acceptanceRisk === 'medium' || project.qualityIssues >= 2 || project.satisfaction < 4.0;
  const level = isHigh ? 'high' : isMedium ? 'medium' : 'low';
  const score = level === 'high' ? 3 : level === 'medium' ? 2 : 1;
  const reasons: string[] = [];
  if (project.acceptanceRisk === 'high') reasons.push('验收风险字段标记为高');
  if (project.qualityIssues >= 3) reasons.push(`质量问题数${project.qualityIssues}项（≥3）`);
  if (project.satisfaction < 3.8) reasons.push(`客户满意度${project.satisfaction}（<3.8）`);
  return {
    score, level, usage: 100,
    description: `验收风险${level === 'high' ? '高' : level === 'medium' ? '中' : '低'}。${reasons.length > 0 ? '原因：' + reasons.join('；') + '。' : ''}`,
    suggestion: level === 'high' ? '优先复核验收材料完整性和版本一致性，安排与客户的验收沟通会议，逐项确认交付物。'
      : level === 'medium' ? '关注验收材料准备情况，提前与客户对齐验收标准。'
      : '验收风险低，按计划推进。',
  };
}

export function analyzeLocalRisk(project: Project): RiskAnalysis {
  const costRisk = analyzeCostRisk(project);
  const scheduleRisk = analyzeScheduleRisk(project);
  const acceptanceRisk = analyzeAcceptanceRisk(project);
  const overallScore = costRisk.score + scheduleRisk.score + acceptanceRisk.score;
  const overallLevel = overallScore >= 7 ? 'high' : overallScore >= 4 ? 'medium' : 'low';
  return { costRisk, scheduleRisk, acceptanceRisk, overallLevel, overallScore };
}

// ===== 归因 =====
function generateCostAttributions(project: Project): AttributionItem[] {
  const overAmount = project.actualCost - project.budget;
  if (overAmount <= 0) return [];
  const items: AttributionItem[] = [];
  if (project.qualityIssues > 0) {
    const ratio = Math.min(0.4, project.qualityIssues * 0.08);
    items.push({ factor: '返工成本', ratio, amount: Number((overAmount * ratio).toFixed(1)) });
  }
  if (project.clientType.includes('产品') || project.clientType.includes('实施')) {
    const ratio = 0.3;
    items.push({ factor: '外包超支', ratio, amount: Number((overAmount * ratio).toFixed(1)) });
  }
  if (project.clientType.includes('咨询') || project.clientType.includes('交付')) {
    const ratio = 0.2;
    items.push({ factor: '差旅超支', ratio, amount: Number((overAmount * ratio).toFixed(1)) });
  }
  const usedRatio = items.reduce((s, i) => s + i.ratio, 0);
  if (usedRatio < 1) {
    items.push({ factor: '人天超支', ratio: Number((1 - usedRatio).toFixed(2)), amount: Number((overAmount * (1 - usedRatio)).toFixed(1)) });
  }
  return items;
}

// ===== 整改建议 =====
function generateLocalRemediations(project: Project, riskAnalysis: RiskAnalysis): RemediationAction[] {
  const actions: RemediationAction[] = [];
  if (riskAnalysis.costRisk.level === 'high') {
    actions.push(
      { id: `REM-${project.code}-1`, title: '减少返工次数', description: `针对${project.qualityIssues}项质量问题，建立质量门禁，减少返工导致的成本浪费。`, estimatedSaving: Number(((project.actualCost - project.budget) * 0.25).toFixed(1)), difficulty: 'medium', timeline: '1-2个月', priority: 'high' },
      { id: `REM-${project.code}-2`, title: '优化外包采购', description: '重新评估外包供应商报价，对比市场价格，优化采购流程降低外包成本。', estimatedSaving: Number(((project.actualCost - project.budget) * 0.2).toFixed(1)), difficulty: 'medium', timeline: '2-3个月', priority: 'high' },
      { id: `REM-${project.code}-3`, title: '控制人天投入', description: '审核项目人天投入，识别低效环节，优化人员配置减少不必要的人天消耗。', estimatedSaving: Number(((project.actualCost - project.budget) * 0.15).toFixed(1)), difficulty: 'easy', timeline: '2-4周', priority: 'medium' },
    );
  }
  if (riskAnalysis.acceptanceRisk.level === 'high') {
    actions.push(
      { id: `REM-${project.code}-4`, title: '提前准备验收材料', description: '提前整理验收所需文档和交付物，确保版本一致性和完整性，避免延期验收。', estimatedSaving: 0.6, difficulty: 'easy', timeline: '1-2周', priority: 'high' },
      { id: `REM-${project.code}-5`, title: '安排验收预沟通', description: '与客户提前沟通验收标准和流程，对齐预期，降低验收不通过风险。', estimatedSaving: 1.0, difficulty: 'easy', timeline: '1周', priority: 'high' },
    );
  }
  if (project.qualityIssues >= 3) {
    actions.push(
      { id: `REM-${project.code}-6`, title: '建立质量门禁机制', description: `针对${project.qualityIssues}项质量问题，建立交付前质量检查清单，逐项确认后才能提交验收。`, estimatedSaving: Number((project.qualityIssues * 0.3).toFixed(1)), difficulty: 'medium', timeline: '2-4周', priority: 'high' },
    );
  }
  return actions;
}

// ===== 问题生成 =====
function generateLocalIssues(project: Project, riskAnalysis: RiskAnalysis): Issue[] {
  const issues: Issue[] = [];
  if (riskAnalysis.costRisk.level === 'high') {
    const attributions = generateCostAttributions(project);
    const remediations = generateLocalRemediations(project, riskAnalysis).filter(r => r.id.includes('1') || r.id.includes('2') || r.id.includes('3'));
    issues.push({ id: `ISS-${project.code}-1`, title: '成本超支风险', description: `项目成本使用率${riskAnalysis.costRisk.usage}%，已超出预算。需要确认超支原因及对利润的影响。`, priority: 'high', suggestion: '优先人工复核成本超支原因，确认是否为合理变更。', attributions, remediations });
  }
  if (riskAnalysis.scheduleRisk.level !== 'low') {
    issues.push({ id: `ISS-${project.code}-2`, title: '周期接近上限', description: `周期使用率${riskAnalysis.scheduleRisk.usage}%，接近计划周期上限。`, priority: riskAnalysis.scheduleRisk.level === 'high' ? 'high' : 'medium', suggestion: '加快执行进度，评估剩余工作能否在计划周期内完成。' });
  }
  if (riskAnalysis.acceptanceRisk.level === 'high') {
    const remediations = generateLocalRemediations(project, riskAnalysis).filter(r => r.id.includes('4') || r.id.includes('5') || r.id.includes('6'));
    issues.push({ id: `ISS-${project.code}-3`, title: '验收风险高', description: riskAnalysis.acceptanceRisk.description, priority: 'high', suggestion: '优先复核验收材料完整性和版本一致性，安排验收沟通会议。', remediations });
  }
  if (project.qualityIssues >= 3) {
    issues.push({ id: `ISS-${project.code}-4`, title: '质量问题较多', description: `质量问题数${project.qualityIssues}项，超过阈值（≥3），交付质量可能需要人工介入。`, priority: 'high', suggestion: '对质量问题逐项分析根因，制定整改计划。' });
  }
  if (project.satisfaction < 3.8) {
    issues.push({ id: `ISS-${project.code}-5`, title: '客户满意度偏低', description: `客户满意度${project.satisfaction}，低于阈值（<3.8），需关注客户关系维护。`, priority: 'high', suggestion: '主动与客户沟通，了解不满意的具体原因，制定改善计划。' });
  }
  return issues;
}

// ===== 建议生成 =====
function generateLocalSuggestions(project: Project, riskAnalysis: RiskAnalysis, missingCount: number): string[] {
  const suggestions: string[] = [];
  if (riskAnalysis.overallLevel === 'high') suggestions.push('该项目综合风险等级为高，建议项目经理优先介入，逐项确认风险原因并制定应对措施。');
  if (riskAnalysis.costRisk.level === 'high') suggestions.push('成本已超预算，需确认超支是否为合理变更，评估对项目利润的影响。');
  if (riskAnalysis.scheduleRisk.level !== 'low') suggestions.push('周期接近或超出计划，建议与客户沟通交付计划调整，并评估是否需要变更合同。');
  if (riskAnalysis.acceptanceRisk.level === 'high') suggestions.push('验收风险高，建议优先检查验收材料版本一致性和完整性，安排验收沟通会议。');
  if (missingCount > 0) suggestions.push(`缺失${missingCount}项材料，建议尽快补充，避免影响验收和交付。`);
  if (project.qualityIssues >= 3) suggestions.push('质量问题较多，建议加强交付质量检查，对已发现问题逐项整改。');
  if (project.satisfaction < 3.8) suggestions.push('客户满意度偏低，建议主动沟通了解原因，制定客户关系改善计划。');
  suggestions.push('以上建议为初步判断，涉及成本、风险、验收和合规的结论必须人工复核确认。');
  return suggestions;
}

// ===== 健康评分 =====
export function calcLocalHealthScore(project: Project, riskAnalysis: RiskAnalysis): HealthScore {
  const costUsage = (project.actualCost / project.budget) * 100;
  const scheduleUsage = (project.elapsedDays / project.plannedDays) * 100;
  const cost = Math.max(0, Math.round(100 - Math.max(0, costUsage - 80) * 2.5));
  const schedule = Math.max(0, Math.round(100 - Math.max(0, scheduleUsage - 80) * 2.5));
  const quality = Math.max(0, Math.round(100 - project.qualityIssues * 15));
  const acceptance = project.acceptanceRisk === 'high' ? 40 : project.acceptanceRisk === 'medium' ? 70 : 100;
  const risk = Math.max(0, Math.round(100 - riskAnalysis.overallScore * 10));
  const overall = Math.round(cost * 0.25 + schedule * 0.25 + quality * 0.20 + acceptance * 0.15 + risk * 0.15);
  const grade: HealthScore['grade'] = overall >= 85 ? 'A' : overall >= 70 ? 'B' : overall >= 50 ? 'C' : 'D';
  return { cost, schedule, quality, acceptance, risk, overall, grade };
}

// ===== 利润分析 =====
export function calcLocalProfitAnalysis(project: Project): ProfitAnalysis {
  const contractAmount = project.contractAmount;
  const actualCost = project.actualCost;
  const profit = contractAmount - actualCost;
  const profitMargin = Number(((profit / contractAmount) * 100).toFixed(1));
  const budgetVariance = actualCost - project.budget;
  const isCompleted = project.phase === '已完成';
  let costToComplete: number;
  if (isCompleted) { costToComplete = actualCost; }
  else {
    const costUsage = actualCost / project.budget;
    const scheduleUsage = project.elapsedDays / project.plannedDays;
    const projectedUsage = Math.max(costUsage, scheduleUsage);
    costToComplete = Number((project.budget * projectedUsage).toFixed(1));
  }
  const estimatedFinalProfit = Number((contractAmount - costToComplete).toFixed(1));
  return { contractAmount, actualCost, profit, profitMargin, budgetVariance, costToComplete, estimatedFinalProfit };
}

// ===== 案例推演 =====
export function getLocalCaseInference(clientType: string): CaseInference {
  const sameType = projects.filter(p => p.clientType === clientType);
  const avgCycle = sameType.length > 0 ? Math.round(sameType.reduce((s, p) => s + p.plannedDays, 0) / sameType.length) : 60;
  const budgets = sameType.map(p => p.budget);
  const avgBudget = { min: budgets.length > 0 ? Math.min(...budgets) : 0, max: budgets.length > 0 ? Math.max(...budgets) : 0, avg: budgets.length > 0 ? Math.round(budgets.reduce((s, b) => s + b, 0) / budgets.length) : 0 };
  const total = sameType.length || 1;
  const topRisks = [
    { risk: '成本超支', probability: Number((sameType.filter(p => p.actualCost > p.budget).length / total).toFixed(2)), impact: '项目利润率下降，可能影响公司整体经营指标' },
    { risk: '交付延期', probability: Number((sameType.filter(p => p.elapsedDays > p.plannedDays * 0.9).length / total).toFixed(2)), impact: '客户满意度下降，可能触发合同违约条款' },
    { risk: '验收不通过', probability: Number((sameType.filter(p => p.acceptanceRisk === 'high').length / total).toFixed(2)), impact: '需要返工整改，增加额外成本和周期' },
  ];
  const clientTypeCaseMap: Record<string, string> = { '园区服务公司': 'C05', '科技服务公司': 'C01', '高校服务项目组': 'C06', '软件实施团队': 'C04', '检测服务机构': 'C03', '咨询交付团队': 'C02' };
  const relatedCase = cases.find(c => c.id === clientTypeCaseMap[clientType]);
  const startupAdvice: string[] = [];
  if (relatedCase) startupAdvice.push(relatedCase.keyTakeaway);
  startupAdvice.push(`建议项目周期控制在${avgCycle}天左右`);
  startupAdvice.push(`预算建议在${avgBudget.min}-${avgBudget.max}万元区间`);
  const highRiskCount = sameType.filter(p => p.riskLevel === 'high').length;
  if (highRiskCount > 0) startupAdvice.push(`同类项目高风险比例${Math.round((highRiskCount / total) * 100)}%，需重点关注成本和进度管控`);
  const referenceCases = cases.filter(c => c.id === clientTypeCaseMap[clientType] || c.similarity >= 0.75).map(c => c.projectCode);
  return { clientType, avgCycle, avgBudget, topRisks, startupAdvice, referenceCases };
}

// ===== 项目详情 =====
export function getLocalProjectDetail(id: string): ProjectDetail | null {
  const project = getLocalProjectById(id);
  if (!project) return null;
  const clientFeedback = getLocalFeedbacks(project.id);
  const missingMaterials = getLocalMissingMaterials(project.id);
  const similarCases = getLocalSimilarCases(project);
  const riskAnalysis = analyzeLocalRisk(project);
  const issues = generateLocalIssues(project, riskAnalysis);
  const suggestions = generateLocalSuggestions(project, riskAnalysis, missingMaterials.length);
  const healthScore = calcLocalHealthScore(project, riskAnalysis);
  const caseInference = getLocalCaseInference(project.clientType);
  const profitAnalysis = calcLocalProfitAnalysis(project);
  return { ...project, healthScore, clientFeedback, missingMaterials, similarCases, riskAnalysis, issues, suggestions, caseInference, profitAnalysis };
}

// ===== 报告生成 =====
export function generateLocalReport(projectId: string): Report | null {
  const detail = getLocalProjectDetail(projectId);
  if (!detail) return null;
  const sections: ReportSection[] = [
    { title: '项目概况', content: `项目编号：${detail.code}\n项目名称：${detail.name}\n客户类型：${detail.clientType}\n项目阶段：${detail.phase}\n合同金额：${detail.contractAmount}万元\n预算：${detail.budget}万元\n已发生成本：${detail.actualCost}万元\n利润：${detail.profitAnalysis.profit}万元（利润率${detail.profitAnalysis.profitMargin}%）\n健康评分：${detail.healthScore.overall}分（${detail.healthScore.grade}级）`, type: 'overview' },
    { title: '风险分析', content: `综合风险等级：${detail.riskAnalysis.overallLevel}\n\n成本风险（${detail.riskAnalysis.costRisk.level}）：${detail.riskAnalysis.costRisk.description}\n周期风险（${detail.riskAnalysis.scheduleRisk.level}）：${detail.riskAnalysis.scheduleRisk.description}\n验收风险（${detail.riskAnalysis.acceptanceRisk.level}）：${detail.riskAnalysis.acceptanceRisk.description}`, type: 'risk' },
    { title: '客户反馈', content: detail.clientFeedback.map(f => `[${f.date}] ${f.content}（来源：${f.source}）`).join('\n\n') || '暂无客户反馈记录。', type: 'feedback' },
    { title: '缺失材料', content: detail.missingMaterials.length > 0 ? detail.missingMaterials.map(m => `□ ${m.name}（${m.category}）`).join('\n') : '所有材料已齐备。', type: 'materials' },
    { title: '建议行动', content: detail.suggestions.map((s, i) => `${i + 1}. ${s}`).join('\n'), type: 'suggestions' },
  ];
  return { id: `RPT-${detail.code}-${Date.now()}`, projectId: detail.id, generatedAt: new Date().toISOString(), sections };
}

// ===== CEO驾驶舱 =====
export function getLocalCEOOverview(): CEOOverview {
  const totalProjects = projects.length;
  const highRiskCount = projects.filter(p => p.riskLevel === 'high').length;
  const totalOverBudget = projects.filter(p => p.actualCost > p.budget).reduce((s, p) => s + (p.actualCost - p.budget), 0);
  const allIssues = projects.flatMap(p => { const r = analyzeLocalRisk(p); return generateLocalIssues(p, r); });
  const unclosedRisks = allIssues.length;

  // TOP3危险项目
  const projectScores = projects.map(p => {
    const r = analyzeLocalRisk(p);
    const h = calcLocalHealthScore(p, r);
    const mainRisk = r.costRisk.level === 'high' ? '成本超支' : r.acceptanceRisk.level === 'high' ? '验收风险' : r.scheduleRisk.level !== 'low' ? '周期延期' : '综合风险';
    return { id: p.id, code: p.code, name: p.name, riskLevel: p.riskLevel, healthScore: h.overall, mainRisk, overBudget: Math.max(0, p.actualCost - p.budget) };
  });
  const topDangerProjects = projectScores.sort((a, b) => a.healthScore - b.healthScore).slice(0, 3);

  // 服务类型利润
  const typeGroups: Record<string, Project[]> = {};
  projects.forEach(p => { (typeGroups[p.clientType] = typeGroups[p.clientType] || []).push(p); });
  const serviceTypeProfits: ServiceTypeProfit[] = Object.entries(typeGroups).map(([type, ps]) => {
    const totalRevenue = ps.reduce((s, p) => s + p.contractAmount, 0);
    const totalProfit = ps.reduce((s, p) => s + (p.contractAmount - p.actualCost), 0);
    return { serviceType: type, avgProfitMargin: Number(((totalProfit / totalRevenue) * 100).toFixed(1)), projectCount: ps.length, totalRevenue, totalProfit };
  });

  // 月度趋势（模拟6个月）
  const monthlyTrend = [];
  const months = ['2025-07', '2025-08', '2025-09', '2025-10', '2025-11', '2025-12'];
  for (let i = 0; i < 6; i++) {
    const revenue = Math.round(80 + Math.random() * 60);
    const cost = Math.round(50 + Math.random() * 40);
    monthlyTrend.push({ month: months[i], revenue, cost, profit: revenue - cost });
  }

  return { totalProjects, highRiskCount, totalOverBudget, unclosedRisks, topDangerProjects, serviceTypeProfits, monthlyTrend };
}
