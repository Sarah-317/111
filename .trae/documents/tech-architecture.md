## 1. 架构设计

```mermaid
flowchart TB
    subgraph Frontend["前端层"]
        A["React + TypeScript"]
        B["Tailwind CSS"]
        C["Zustand 状态管理"]
    end

    subgraph Backend["后端层"]
        D["Express.js API"]
        E["资料检索Agent"]
        F["风险分析Agent"]
        G["报告生成Agent"]
    end

    subgraph Data["数据层"]
        H["Mock项目数据"]
        I["项目知识库"]
    end

    A --> D
    D --> E
    D --> F
    D --> G
    E --> I
    E --> H
    F --> H
    G --> H
```

## 2. 技术说明

- **前端**：React@18 + TypeScript + Tailwind CSS@3 + Vite
- **初始化工具**：vite-init
- **后端**：Express@4 + TypeScript（ESM格式）
- **数据库**：Mock数据（JSON文件模拟），适合Demo快速展示
- **状态管理**：Zustand
- **路由**：react-router-dom
- **图标**：lucide-react

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 项目指挥台（Dashboard），含搜索和项目列表 |
| `/project/:id` | 项目详情页，含风险分析、材料清单、客户反馈 |
| `/report/:id` | 报告生成页，预览和导出经营诊断报告 |

## 4. API定义

### 4.1 项目相关API

```typescript
// 获取项目列表
GET /api/projects
Response: Project[]

// 搜索项目
GET /api/projects/search?q=keyword
Response: Project[]

// 获取项目详情
GET /api/projects/:id
Response: ProjectDetail

// 获取项目风险分析
GET /api/projects/:id/risk
Response: RiskAnalysis

// 获取项目缺失材料
GET /api/projects/:id/materials
Response: MaterialCheck[]

// 获取历史案例
GET /api/projects/:id/cases
Response: Case[]
```

### 4.2 报告相关API

```typescript
// 生成报告
POST /api/reports/generate
Body: { projectId: string; modules: string[] }
Response: Report

// 获取报告
GET /api/reports/:id
Response: Report
```

### 4.3 Agent相关API

```typescript
// 资料检索Agent
POST /api/agents/search
Body: { query: string; projectId?: string }
Response: SearchResult

// 风险分析Agent
POST /api/agents/risk-analysis
Body: { projectId: string }
Response: RiskAnalysis

// 报告生成Agent
POST /api/agents/report-generate
Body: { projectId: string; confirmedData: ProjectDetail }
Response: Report
```

### 4.4 数据类型定义

```typescript
interface Project {
  id: string;
  name: string;
  code: string;           // 如 P002
  clientType: string;     // 咨询交付/产品交付
  phase: string;          // 执行中/验收中/已完成
  budget: number;         // 预算（万）
  actualCost: number;     // 已发生成本（万）
  startDate: string;
  endDate: string;
  riskLevel: 'high' | 'medium' | 'low';
}

interface ProjectDetail extends Project {
  clientFeedback: FeedbackItem[];
  missingMaterials: MaterialCheck[];
  similarCases: Case[];
  riskAnalysis: RiskAnalysis;
  issues: Issue[];
  suggestions: string[];
}

interface RiskAnalysis {
  costRisk: RiskItem;      // 成本风险
  scheduleRisk: RiskItem;  // 周期风险
  acceptanceRisk: RiskItem;// 验收风险
  overallLevel: 'high' | 'medium' | 'low';
  overallScore: number;
}

interface RiskItem {
  score: number;           // 0-100
  level: 'high' | 'medium' | 'low';
  usage: number;           // 使用率百分比
  description: string;
  suggestion: string;
}

interface FeedbackItem {
  id: string;
  content: string;
  source: string;
  date: string;
  sentiment: 'positive' | 'neutral' | 'negative';
}

interface MaterialCheck {
  id: string;
  name: string;
  isComplete: boolean;
  category: string;
}

interface Case {
  id: string;
  projectCode: string;
  projectName: string;
  similarity: number;
  keyTakeaway: string;
}

interface Issue {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  suggestion: string;
}

interface Report {
  id: string;
  projectId: string;
  generatedAt: string;
  sections: ReportSection[];
}

interface ReportSection {
  title: string;
  content: string;
  type: 'overview' | 'risk' | 'feedback' | 'materials' | 'suggestions';
}
```

## 5. 服务器架构图

```mermaid
flowchart LR
    A["Controller"] --> B["Agent Router"]
    B --> C["资料检索Agent"]
    B --> D["风险分析Agent"]
    B --> E["报告生成Agent"]
    C --> F["Mock数据"]
    D --> F
    E --> F
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    Project ||--o{ FeedbackItem : has
    Project ||--o{ MaterialCheck : has
    Project ||--o{ Issue : has
    Project ||--|| RiskAnalysis : has
    RiskAnalysis ||--|| RiskItem : "costRisk"
    RiskAnalysis ||--|| RiskItem : "scheduleRisk"
    RiskAnalysis ||--|| RiskItem : "acceptanceRisk"
    Project ||--o{ Case : "similarCases"
    Project ||--o{ Report : generates
    Report ||--o{ ReportSection : contains
```

### 6.2 Mock数据设计

项目数据以JSON文件存储在 `api/data/` 目录下，包含：
- `projects.json`：8-10个模拟项目，覆盖不同风险等级和阶段
- `feedbacks.json`：客户反馈记录
- `materials.json`：材料清单和完成状态
- `cases.json`：历史案例库

风险计算规则（来自题目）：
- **成本使用率** = 已发生成本 / 预算 × 100%
  - >100% → 高风险
  - 80%-100% → 中风险
  - <80% → 低风险
- **周期使用率** = 已用时间 / 总周期 × 100%
  - >100% → 高风险
  - 80%-100% → 中风险
  - <80% → 低风险
- **验收风险**：基于客户反馈负面比例和材料缺失情况综合评估
