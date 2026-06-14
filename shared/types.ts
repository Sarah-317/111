export interface Project {
  id: string;
  name: string;
  code: string;
  clientType: string;
  phase: string;
  budget: number;
  actualCost: number;
  startDate: string;
  endDate: string;
  plannedDays: number;
  elapsedDays: number;
  riskLevel: 'high' | 'medium' | 'low';
  qualityIssues: number;
  satisfaction: number;
  acceptanceRisk: 'high' | 'medium' | 'low';
  contractAmount: number;  // 合同金额（万）
  healthScore?: HealthScore;
}

export interface RiskAnalysis {
  costRisk: RiskItem;
  scheduleRisk: RiskItem;
  acceptanceRisk: RiskItem;
  overallLevel: 'high' | 'medium' | 'low';
  overallScore: number;
}

export interface RiskItem {
  score: number;
  level: 'high' | 'medium' | 'low';
  usage: number;
  description: string;
  suggestion: string;
  attributions?: AttributionItem[];
}

export interface FeedbackItem {
  id: string;
  projectId: string;
  content: string;
  source: string;
  date: string;
  sentiment: 'positive' | 'neutral' | 'negative';
}

export interface MaterialCheck {
  id: string;
  projectId: string;
  name: string;
  isComplete: boolean;
  category: string;
}

export interface Case {
  id: string;
  projectCode: string;
  projectName: string;
  similarity: number;
  keyTakeaway: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  suggestion: string;
  attributions?: AttributionItem[];
  remediations?: RemediationAction[];
}

export interface ProjectDetail extends Project {
  clientFeedback: FeedbackItem[];
  missingMaterials: MaterialCheck[];
  similarCases: Case[];
  riskAnalysis: RiskAnalysis;
  issues: Issue[];
  suggestions: string[];
  caseInference?: CaseInference;
  profitAnalysis?: ProfitAnalysis;
}

export interface Report {
  id: string;
  projectId: string;
  generatedAt: string;
  sections: ReportSection[];
}

export interface ReportSection {
  title: string;
  content: string;
  type: 'overview' | 'risk' | 'feedback' | 'materials' | 'suggestions';
}

// 归因项
export interface AttributionItem {
  factor: string;        // 归因因素，如"返工成本"、"外包超支"、"差旅超支"
  ratio: number;         // 归因比例 0-1
  amount: number;        // 归因金额（万）
}

// 整改建议
export interface RemediationAction {
  id: string;
  title: string;               // 如"减少返工次数"
  description: string;         // 具体描述
  estimatedSaving: number;     // 预计节省/追回金额（万）
  difficulty: 'easy' | 'medium' | 'hard';  // 实施难度
  timeline: string;            // 预计见效时间
  priority: 'high' | 'medium' | 'low';
}

// 案例推演
export interface CaseInference {
  clientType: string;           // 客户类型
  avgCycle: number;             // 平均周期（天）
  avgBudget: { min: number; max: number; avg: number };  // 预算范围（万）
  topRisks: Array<{
    risk: string;
    probability: number;        // 发生概率 0-1
    impact: string;             // 影响描述
  }>;
  startupAdvice: string[];      // 启动阶段建议
  referenceCases: string[];     // 参考案例编号
}

// 健康评分
export interface HealthScore {
  cost: number;        // 成本健康分 0-100
  schedule: number;    // 进度健康分 0-100
  quality: number;     // 质量健康分 0-100
  acceptance: number;  // 验收健康分 0-100
  risk: number;        // 风险健康分 0-100
  overall: number;     // 综合分 0-100
  grade: 'A' | 'B' | 'C' | 'D';  // 等级
}

// 利润分析
export interface ProfitAnalysis {
  contractAmount: number;     // 合同金额
  actualCost: number;         // 已发生成本
  profit: number;             // 利润 = 合同金额 - 已发生成本
  profitMargin: number;       // 利润率 = 利润/合同金额*100
  budgetVariance: number;     // 预算偏差 = 已发生成本 - 预算
  costToComplete: number;     // 预计完工成本
  estimatedFinalProfit: number; // 预计最终利润
}

// 服务类型利润
export interface ServiceTypeProfit {
  serviceType: string;        // 服务类型
  avgProfitMargin: number;    // 平均利润率
  projectCount: number;       // 项目数量
  totalRevenue: number;       // 总收入
  totalProfit: number;        // 总利润
}

// 自定义Agent配置
export interface CustomAgentConfig {
  id: string
  name: string
  description: string
  systemPrompt: string
  temperature: number
  maxTokens: number
  createdAt: string
}

// 自定义Agent运行结果
export interface CustomAgentRunResult {
  content: string
  reasoning?: string
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number }
}

// CEO驾驶舱
export interface CEOOverview {
  totalProjects: number;
  highRiskCount: number;
  totalOverBudget: number;      // 预计超预算总额（万）
  unclosedRisks: number;        // 待闭环风险数
  topDangerProjects: Array<{
    id: string;
    code: string;
    name: string;
    riskLevel: 'high' | 'medium' | 'low';
    healthScore: number;
    mainRisk: string;           // 主要风险描述
    overBudget: number;         // 超预算金额
  }>;
  serviceTypeProfits: ServiceTypeProfit[];
  monthlyTrend: Array<{
    month: string;
    revenue: number;
    cost: number;
    profit: number;
  }>;
}
