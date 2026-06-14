import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from '@/components/Sidebar';
import Dashboard from '@/pages/Dashboard';
import ProjectDetail from '@/pages/ProjectDetail';
import Report from '@/pages/Report';
import CustomAgents from '@/pages/CustomAgents';

export default function App() {
  return (
    <Router>
      <div className="flex min-h-screen bg-[#0F1117]">
        <Sidebar />
        <main className="flex-1 ml-60 p-6 overflow-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/ceo" element={<Dashboard />} />
            <Route path="/project/:id" element={<ProjectDetail />} />
            <Route path="/report/:id" element={<Report />} />
            <Route path="/agents" element={<CustomAgents />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
