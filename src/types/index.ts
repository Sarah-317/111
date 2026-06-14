// 归因项
export interface AttributionItem {
  factor: string;
  ratio: number;
  amount: number;
}

// 整改建议
export interface RemediationAction {
  id: string;
  title: string;
  description: string;
  estimatedSaving: number;
  difficulty: 'easy' | 'medium' | 'hard';
  timeline: string;
  priority: 'high' | 'medium' | 'low';
}

// 案例推演
export interface CaseInference {
  clientType: string;
  avgCycle: number;
  avgBudget: { min: number; max: number; avg: number };
  topRisks: Array<{
    risk: string;
    probability: number;
    impact: string;
  }>;
  startupAdvice: string[];
  referenceCases: string[];
}

// 健康评分
export interface HealthScore {
  cost: number;
  schedule: number;
  quality: number;
  acceptance: number;
  risk: number;
  overall: number;
  grade: 'A' | 'B' | 'C' | 'D';
}

// 利润分析
export interface ProfitAnalysis {
  contractAmount: number;
  actualCost: number;
  profit: number;
  profitMargin: number;
  budgetVariance: number;
  costToComplete: number;
  estimatedFinalProfit: number;
}

// 服务类型利润
export interface ServiceTypeProfit {
  serviceType: string;
  avgProfitMargin: number;
  projectCount: number;
  totalRevenue: number;
  totalProfit: number;
}

// CEO驾驶舱
export interface CEOOverview {
  totalProjects: number;
  highRiskCount: number;
  totalOverBudget: number;
  unclosedRisks: number;
  topDangerProjects: Array<{
    id: string;
    code: string;
    name: string;
    riskLevel: 'high' | 'medium' | 'low';
    healthScore: number;
    mainRisk: string;
    overBudget: number;
  }>;
  serviceTypeProfits: ServiceTypeProfit[];
  monthlyTrend: Array<{
    month: string;
    revenue: number;
    cost: number;
    profit: number;
  }>;
}

export interface Project {
  id: string;
  name: string;
  code: string;
  clientType: string;
  phase: string;
  budget: number;
  actualCost: number;
  contractAmount: number;
  startDate: string;
  endDate: string;
  plannedDays: number;
  elapsedDays: number;
  riskLevel: 'high' | 'medium' | 'low';
  qualityIssues: number;
  satisfaction: number;
  acceptanceRisk: 'high' | 'medium' | 'low';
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
  type: 'overview' | 'risk' | 'feedback' | 'materials' | 'suggestions' | 'profit';
}

export interface CustomAgentConfig {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  createdAt: string;
}

export interface CustomAgentRunResult {
  content: string;
  reasoning?: string;
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

export interface AIStatus {
  configured: boolean;
  model: string;
}
