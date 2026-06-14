import { Router, type Request, type Response } from 'express';
import { getAllProjects, searchProjects, getProjectDetail } from '../services/searchAgent.js';
import { getCEOOverview } from '../services/ceoAgent.js';

const router = Router();

// GET /api/ceo/overview
router.get('/ceo/overview', (_req: Request, res: Response) => {
  const overview = getCEOOverview();
  res.json({ success: true, data: overview });
});

// GET /api/projects
router.get('/projects', (_req: Request, res: Response) => {
  const projects = getAllProjects();
  res.json({ success: true, data: projects });
});

// GET /api/projects/search?q=keyword
router.get('/projects/search', (req: Request, res: Response) => {
  const q = (req.query.q as string) || '';
  const results = searchProjects(q);
  res.json({ success: true, data: results });
});

// GET /api/projects/:id
router.get('/projects/:id', (req: Request, res: Response) => {
  const detail = getProjectDetail(req.params.id);
  if (!detail) {
    res.status(404).json({ success: false, error: 'Project not found' });
    return;
  }
  res.json({ success: true, data: detail });
});

export default router;
