import { useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, AlertTriangle, Bot, Crown } from 'lucide-react';
import AIStatusBadge from '@/components/AIStatusBadge';

const navItems = [
  { icon: LayoutDashboard, label: '项目指挥台', path: '/' },
  { icon: AlertTriangle, label: '风险总览', path: '/?view=risk' },
  { icon: Crown, label: 'CEO驾驶舱', path: '/ceo' },
  { icon: Bot, label: '自定义Agent', path: '/agents' },
];

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-[#0A0B0F] border-r border-zinc-800 flex flex-col z-50">
      {/* Logo */}
      <div className="h-16 flex items-center gap-2.5 px-5 border-b border-zinc-800">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
          <Bot className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-sm font-semibold text-white tracking-tight">Project COO</h1>
          <p className="text-[10px] text-zinc-500">项目经营官</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1">
        {navItems.map((item) => {
          const isActive = item.path === '/ceo'
            ? location.pathname === '/ceo'
            : item.path === '/agents'
            ? location.pathname === '/agents'
            : location.pathname === item.path ||
              (item.path === '/' && location.pathname === '/');
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-blue-600/10 text-blue-400'
                  : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'
              }`}
            >
              <item.icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : ''}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="px-5 py-4 border-t border-zinc-800 space-y-2">
        <AIStatusBadge />
        <p className="text-[11px] text-zinc-600">v1.0.0</p>
      </div>
    </aside>
  );
}
