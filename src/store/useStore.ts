import { create } from 'zustand';
import type { Project, ProjectDetail, Report, CEOOverview, CustomAgentConfig, AIStatus } from '@/types';
import {
  fetchProjects, searchProjects, fetchProjectDetail, generateReport, fetchCEOOverview,
  checkAIStatus, fetchCustomAgents, createCustomAgent, deleteCustomAgent,
} from '@/utils/api';

interface AppState {
  projects: Project[];
  currentProject: ProjectDetail | null;
  searchQuery: string;
  searchResults: Project[];
  loading: boolean;
  report: Report | null;
  reportLoading: boolean;
  ceoOverview: CEOOverview | null;
  customAgents: CustomAgentConfig[];
  aiStatus: AIStatus;

  loadProjects: () => Promise<void>;
  search: (query: string) => Promise<void>;
  loadProjectDetail: (id: string) => Promise<void>;
  generateProjectReport: (projectId: string, modules: string[]) => Promise<void>;
  setSearchQuery: (query: string) => void;
  clearSearch: () => void;
  clearCurrentProject: () => void;
  clearReport: () => void;
  loadCEOOverview: () => Promise<void>;
  loadCustomAgents: () => Promise<void>;
  loadAIStatus: () => Promise<void>;
  addCustomAgent: (config: Omit<CustomAgentConfig, 'id' | 'createdAt'>) => Promise<void>;
  removeCustomAgent: (id: string) => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
  projects: [],
  currentProject: null,
  searchQuery: '',
  searchResults: [],
  loading: false,
  report: null,
  reportLoading: false,
  ceoOverview: null,
  customAgents: [],
  aiStatus: { configured: false, model: '' },

  loadProjects: async () => {
    set({ loading: true });
    try {
      const projects = await fetchProjects();
      set({ projects, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  search: async (query: string) => {
    set({ searchQuery: query, loading: true });
    if (!query.trim()) {
      set({ searchResults: [], loading: false });
      return;
    }
    try {
      const results = await searchProjects(query);
      set({ searchResults: results, loading: false });
    } catch {
      set({ searchResults: [], loading: false });
    }
  },

  loadProjectDetail: async (id: string) => {
    set({ loading: true });
    try {
      const detail = await fetchProjectDetail(id);
      set({ currentProject: detail, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  generateProjectReport: async (projectId: string, modules: string[]) => {
    set({ reportLoading: true });
    try {
      const report = await generateReport(projectId, modules);
      set({ report, reportLoading: false });
    } catch {
      set({ reportLoading: false });
    }
  },

  setSearchQuery: (query: string) => set({ searchQuery: query }),
  clearSearch: () => set({ searchQuery: '', searchResults: [] }),
  clearCurrentProject: () => set({ currentProject: null }),
  clearReport: () => set({ report: null }),

  loadCEOOverview: async () => {
    try {
      const ceoOverview = await fetchCEOOverview();
      set({ ceoOverview });
    } catch {
      // silently fail
    }
  },

  loadCustomAgents: async () => {
    try {
      const customAgents = await fetchCustomAgents();
      set({ customAgents });
    } catch {
      // silently fail
    }
  },

  loadAIStatus: async () => {
    try {
      const aiStatus = await checkAIStatus();
      set({ aiStatus });
    } catch {
      set({ aiStatus: { configured: false, model: '' } });
    }
  },

  addCustomAgent: async (config: Omit<CustomAgentConfig, 'id' | 'createdAt'>) => {
    const agent = await createCustomAgent(config);
    set({ customAgents: [...get().customAgents, agent] });
  },

  removeCustomAgent: async (id: string) => {
    await deleteCustomAgent(id);
    set({ customAgents: get().customAgents.filter((a) => a.id !== id) });
  },
}));
