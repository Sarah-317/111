import { Router, type Request, type Response } from 'express'
import { searchByKeyword, getProjectDetail, getCaseInference, calcHealthScore, calcProfitAnalysis, searchWithAI } from '../services/searchAgent.js'
import { analyzeRisk, generateIssues, generateSuggestions, generateAIAttributions, generateAIRemediations } from '../services/riskAgent.js'
import { getProjectById } from '../services/searchAgent.js'
import { getMissingMaterials } from '../services/searchAgent.js'
import { generateProjectReport, generateBatchReport, generateAIReport } from '../services/reportAgent.js'
import { isMimoConfigured } from '../services/mimoClient.js'
import { createCustomAgent, getCustomAgents, getCustomAgent, deleteCustomAgent, runCustomAgent } from '../services/customAgent.js'

const router = Router()

router.post('/search', (req: Request, res: Response): void => {
  const { keyword, projectId } = req.body

  if (projectId) {
    const detail = getProjectDetail(projectId)
    if (!detail) {
      res.status(404).json({ success: false, error: '项目不存在' })
      return
    }
    res.json({ success: true, data: { project: detail, query: { projectId } } })
    return
  }

  if (keyword) {
    const results = searchByKeyword(keyword)
    res.json({ success: true, data: { projects: results, query: { keyword } } })
    return
  }

  res.status(400).json({ success: false, error: '请提供 keyword 或 projectId 参数' })
})

router.post('/risk-analysis', (req: Request, res: Response): void => {
  const { projectId } = req.body
  if (!projectId) {
    res.status(400).json({ success: false, error: '请提供 projectId 参数' })
    return
  }

  const project = getProjectById(projectId)
  if (!project) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  const riskAnalysis = analyzeRisk(project)
  const issues = generateIssues(project, riskAnalysis)
  const missingMaterials = getMissingMaterials(project.id)
  const suggestions = generateSuggestions(project, riskAnalysis, missingMaterials.length)

  res.json({
    success: true,
    data: {
      projectId: project.id,
      projectName: project.name,
      riskAnalysis,
      issues,
      suggestions,
    },
  })
})

router.post('/report-generate', (req: Request, res: Response): void => {
  const { projectId, batch } = req.body

  if (batch) {
    const reports = generateBatchReport()
    res.json({ success: true, data: { reports, count: reports.length } })
    return
  }

  if (!projectId) {
    res.status(400).json({ success: false, error: '请提供 projectId 参数或设置 batch=true' })
    return
  }

  const report = generateProjectReport(projectId)
  if (!report) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  res.json({ success: true, data: report })
})

router.post('/case-inference', (req: Request, res: Response): void => {
  const { clientType, projectId } = req.body

  let targetType = clientType
  if (!targetType && projectId) {
    const project = getProjectById(projectId)
    if (!project) {
      res.status(404).json({ success: false, error: '项目不存在' })
      return
    }
    targetType = project.clientType
  }

  if (!targetType) {
    res.status(400).json({ success: false, error: '请提供 clientType 或 projectId 参数' })
    return
  }

  const caseInference = getCaseInference(targetType)
  res.json({ success: true, data: caseInference })
})

router.post('/health-score', (req: Request, res: Response): void => {
  const { projectId } = req.body
  if (!projectId) {
    res.status(400).json({ success: false, error: '请提供 projectId 参数' })
    return
  }

  const project = getProjectById(projectId)
  if (!project) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  const riskAnalysis = analyzeRisk(project)
  const healthScore = calcHealthScore(project, riskAnalysis)
  res.json({ success: true, data: healthScore })
})

router.post('/profit-analysis', (req: Request, res: Response): void => {
  const { projectId } = req.body
  if (!projectId) {
    res.status(400).json({ success: false, error: '请提供 projectId 参数' })
    return
  }

  const project = getProjectById(projectId)
  if (!project) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  const profitAnalysis = calcProfitAnalysis(project)
  res.json({ success: true, data: profitAnalysis })
})

// ===== AI增强路由 =====

// AI增强搜索
router.post('/ai-search', async (req: Request, res: Response): Promise<void> => {
  const { keyword } = req.body
  if (!keyword) {
    res.status(400).json({ success: false, error: '请提供 keyword 参数' })
    return
  }

  try {
    const result = await searchWithAI(keyword)
    res.json({ success: true, data: result })
  } catch (error) {
    console.error('AI search error:', error)
    res.status(500).json({ success: false, error: 'AI搜索服务异常' })
  }
})

// AI增强风险分析
router.post('/ai-risk-analysis', async (req: Request, res: Response): Promise<void> => {
  const { projectId, issueType } = req.body
  if (!projectId) {
    res.status(400).json({ success: false, error: '请提供 projectId 参数' })
    return
  }

  const project = getProjectById(projectId)
  if (!project) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  try {
    const riskAnalysis = analyzeRisk(project)
    const [attributions, remediations] = await Promise.all([
      generateAIAttributions(project, riskAnalysis),
      generateAIRemediations(project, riskAnalysis, issueType || '综合风险'),
    ])

    res.json({
      success: true,
      data: {
        projectId: project.id,
        projectName: project.name,
        riskAnalysis,
        aiAttributions: attributions,
        aiRemediations: remediations,
      },
    })
  } catch (error) {
    console.error('AI risk analysis error:', error)
    res.status(500).json({ success: false, error: 'AI风险分析服务异常' })
  }
})

// AI增强报告生成
router.post('/ai-report-generate', async (req: Request, res: Response): Promise<void> => {
  const { projectId } = req.body
  if (!projectId) {
    res.status(400).json({ success: false, error: '请提供 projectId 参数' })
    return
  }

  try {
    const report = await generateAIReport(projectId)
    if (!report) {
      res.status(404).json({ success: false, error: '项目不存在' })
      return
    }
    res.json({ success: true, data: report })
  } catch (error) {
    console.error('AI report generation error:', error)
    res.status(500).json({ success: false, error: 'AI报告生成服务异常' })
  }
})

// 检查Mimo API是否已配置
router.get('/status', (_req: Request, res: Response): void => {
  res.json({
    success: true,
    data: {
      aiAvailable: isMimoConfigured(),
    },
  })
})

// ===== 自定义Agent路由 =====

// 创建自定义Agent
router.post('/custom', (req: Request, res: Response): void => {
  const { name, description, systemPrompt, temperature, maxTokens } = req.body
  if (!name || !systemPrompt) {
    res.status(400).json({ success: false, error: '请提供 name 和 systemPrompt 参数' })
    return
  }

  const agent = createCustomAgent({
    name,
    description: description || '',
    systemPrompt,
    temperature: temperature ?? 0.7,
    maxTokens: maxTokens ?? 2048,
  })

  res.json({ success: true, data: agent })
})

// 获取所有自定义Agent
router.get('/custom', (_req: Request, res: Response): void => {
  const agents = getCustomAgents()
  res.json({ success: true, data: agents })
})

// 删除自定义Agent
router.delete('/custom/:id', (req: Request, res: Response): void => {
  const { id } = req.params
  const deleted = deleteCustomAgent(id)
  if (!deleted) {
    res.status(404).json({ success: false, error: 'Agent不存在' })
    return
  }
  res.json({ success: true, data: { id } })
})

// 运行自定义Agent
router.post('/custom/:id/run', async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params
  const { input } = req.body
  if (!input) {
    res.status(400).json({ success: false, error: '请提供 input 参数' })
    return
  }

  const agent = getCustomAgent(id)
  if (!agent) {
    res.status(404).json({ success: false, error: 'Agent不存在' })
    return
  }

  try {
    const result = await runCustomAgent(id, input)
    res.json({ success: true, data: result })
  } catch (error) {
    console.error('Custom agent run error:', error)
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Agent运行失败' })
  }
})

export default router
