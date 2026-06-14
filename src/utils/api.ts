import type { Project, ProjectDetail, Report, CEOOverview, CustomAgentConfig, CustomAgentRunResult, AIStatus } from '@/types';

const API_BASE = '/api';

export async function fetchProjects(): Promise<Project[]> {
  const res = await fetch(`${API_BASE}/projects`);
  if (!res.ok) throw new Error('Failed to fetch projects');
  const json = await res.json();
  return json.data ?? json;
}

export async function searchProjects(query: string): Promise<Project[]> {
  const res = await fetch(`${API_BASE}/projects/search?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('Failed to search projects');
  const json = await res.json();
  return json.data ?? json;
}

export async function fetchProjectDetail(id: string): Promise<ProjectDetail> {
  const res = await fetch(`${API_BASE}/projects/${id}`);
  if (!res.ok) throw new Error('Failed to fetch project detail');
  const json = await res.json();
  return json.data ?? json;
}

export async function generateReport(projectId: string, _modules: string[]): Promise<Report> {
  const res = await fetch(`${API_BASE}/agents/report-generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId }),
  });
  if (!res.ok) throw new Error('Failed to generate report');
  const json = await res.json();
  return json.data ?? json;
}

export async function fetchCEOOverview(): Promise<CEOOverview> {
  const res = await fetch(`${API_BASE}/ceo/overview`);
  if (!res.ok) throw new Error('Failed to fetch CEO overview');
  const json = await res.json();
  return json.data ?? json;
}

export async function checkAIStatus(): Promise<AIStatus> {
  const res = await fetch(`${API_BASE}/agents/status`);
  if (!res.ok) return { configured: false, model: '' };
  const json = await res.json();
  return json.data ?? json;
}

export async function createCustomAgent(config: Omit<CustomAgentConfig, 'id' | 'createdAt'>): Promise<CustomAgentConfig> {
  const res = await fetch(`${API_BASE}/agents/custom`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
  if (!res.ok) throw new Error('Failed to create agent');
  const json = await res.json();
  return json.data ?? json;
}

export async function fetchCustomAgents(): Promise<CustomAgentConfig[]> {
  const res = await fetch(`${API_BASE}/agents/custom`);
  if (!res.ok) throw new Error('Failed to fetch agents');
  const json = await res.json();
  return json.data ?? json;
}

export async function deleteCustomAgent(id: string): Promise<void> {
  await fetch(`${API_BASE}/agents/custom/${id}`, { method: 'DELETE' });
}

export async function runCustomAgent(id: string, input: string): Promise<CustomAgentRunResult> {
  const res = await fetch(`${API_BASE}/agents/custom/${id}/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ input }),
  });
  if (!res.ok) throw new Error('Failed to run agent');
  const json = await res.json();
  return json.data ?? json;
}

export async function aiSearch(query: string): Promise<{ projects: unknown[] }> {
  const res = await fetch(`${API_BASE}/agents/ai-search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error('AI search failed');
  const json = await res.json();
  return json.data ?? json;
}

export async function aiRiskAnalysis(projectId: string): Promise<unknown> {
  const res = await fetch(`${API_BASE}/agents/ai-risk-analysis`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId }),
  });
  if (!res.ok) throw new Error('AI risk analysis failed');
  const json = await res.json();
  return json.data ?? json;
}

export async function aiReportGenerate(projectId: string): Promise<unknown> {
  const res = await fetch(`${API_BASE}/agents/ai-report-generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId }),
  });
  if (!res.ok) throw new Error('AI report generation failed');
  const json = await res.json();
  return json.data ?? json;
}
