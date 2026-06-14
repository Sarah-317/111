import type { Project, ProjectDetail, Report, CEOOverview, CustomAgentConfig, CustomAgentRunResult, AIStatus } from '@/types';
import * as local from '@/services/localAnalysis';

const API_BASE = '/api';
let apiAvailable: boolean | null = null;

async function tryApi<T>(apiCall: () => Promise<T>, fallback: () => T): Promise<T> {
  if (apiAvailable === false) return fallback();
  try {
    const result = await apiCall();
    apiAvailable = true;
    return result;
  } catch {
    apiAvailable = false;
    return fallback();
  }
}

export async function fetchProjects(): Promise<Project[]> {
  return tryApi(
    async () => {
      const res = await fetch(`${API_BASE}/projects`);
      if (!res.ok) throw new Error();
      const json = await res.json();
      return json.data ?? json;
    },
    () => local.getAllProjects()
  );
}

export async function searchProjects(query: string): Promise<Project[]> {
  return tryApi(
    async () => {
      const res = await fetch(`${API_BASE}/projects/search?q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error();
      const json = await res.json();
      return json.data ?? json;
    },
    () => local.searchProjects(query)
  );
}

export async function fetchProjectDetail(id: string): Promise<ProjectDetail> {
  return tryApi(
    async () => {
      const res = await fetch(`${API_BASE}/projects/${id}`);
      if (!res.ok) throw new Error();
      const json = await res.json();
      return json.data ?? json;
    },
    () => local.getProjectDetail(id)!
  );
}

export async function generateReport(projectId: string, _modules: string[]): Promise<Report> {
  return tryApi(
    async () => {
      const res = await fetch(`${API_BASE}/agents/report-generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });
      if (!res.ok) throw new Error();
      const json = await res.json();
      return json.data ?? json;
    },
    () => local.generateProjectReport(projectId)!
  );
}

export async function fetchCEOOverview(): Promise<CEOOverview> {
  return tryApi(
    async () => {
      const res = await fetch(`${API_BASE}/ceo/overview`);
      if (!res.ok) throw new Error();
      const json = await res.json();
      return json.data ?? json;
    },
    () => local.getCEOOverview()
  );
}

export async function checkAIStatus(): Promise<AIStatus> {
  return tryApi(
    async () => {
      const res = await fetch(`${API_BASE}/agents/status`);
      if (!res.ok) throw new Error();
      const json = await res.json();
      return json.data ?? json;
    },
    () => ({ configured: false, model: '' })
  );
}

// 自定义Agent - 无后端时返回空/错误
export async function createCustomAgent(config: Omit<CustomAgentConfig, 'id' | 'createdAt'>): Promise<CustomAgentConfig> {
  try {
    const res = await fetch(`${API_BASE}/agents/custom`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    if (!res.ok) throw new Error();
    const json = await res.json();
    return json.data ?? json;
  } catch {
    // 无后端时本地创建
    return {
      ...config,
      id: `local-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
  }
}

export async function fetchCustomAgents(): Promise<CustomAgentConfig[]> {
  try {
    const res = await fetch(`${API_BASE}/agents/custom`);
    if (!res.ok) throw new Error();
    const json = await res.json();
    return json.data ?? json;
  } catch {
    return [];
  }
}

export async function deleteCustomAgent(_id: string): Promise<void> {
  try {
    await fetch(`${API_BASE}/agents/custom/${_id}`, { method: 'DELETE' });
  } catch { /* no-op locally */ }
}

export async function runCustomAgent(_id: string, input: string): Promise<CustomAgentRunResult> {
  try {
    const res = await fetch(`${API_BASE}/agents/custom/${_id}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input }),
    });
    if (!res.ok) throw new Error();
    const json = await res.json();
    return json.data ?? json;
  } catch {
    return { content: 'AI服务暂不可用，请确保后端服务正在运行。' };
  }
}

export async function aiSearch(query: string): Promise<{ projects: unknown[] }> {
  return tryApi(
    async () => {
      const res = await fetch(`${API_BASE}/agents/ai-search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword: query }),
      });
      if (!res.ok) throw new Error();
      const json = await res.json();
      return json.data ?? json;
    },
    () => ({ projects: local.searchByKeyword(query) })
  );
}

export async function aiRiskAnalysis(projectId: string): Promise<unknown> {
  return tryApi(
    async () => {
      const res = await fetch(`${API_BASE}/agents/ai-risk-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });
      if (!res.ok) throw new Error();
      const json = await res.json();
      return json.data ?? json;
    },
    () => {
      const project = local.getProjectById(projectId);
      if (!project) throw new Error('Project not found');
      const riskAnalysis = local.analyzeRisk(project);
      const issues = local.generateIssues(project, riskAnalysis);
      return { projectId, riskAnalysis, issues };
    }
  );
}

export async function aiReportGenerate(projectId: string): Promise<unknown> {
  return tryApi(
    async () => {
      const res = await fetch(`${API_BASE}/agents/ai-report-generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });
      if (!res.ok) throw new Error();
      const json = await res.json();
      return json.data ?? json;
    },
    () => local.generateProjectReport(projectId)!
  );
}
