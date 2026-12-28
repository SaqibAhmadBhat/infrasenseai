import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, Map, BarChart3, Shield, Radio, 
  Bell, ChevronLeft, ChevronRight, Activity, Camera, Settings, FileText, ShieldCheck, X
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/map', icon: Map, label: 'Map View' },
  { path: '/detections', icon: Camera, label: 'Detections' },
  { path: '/live', icon: Radio, label: 'Live Feed' },
  { path: '/analytics', icon: BarChart3, label: 'Analytics' },
  { path: '/reports', icon: FileText, label: 'Reports' },
  { path: '/admin', icon: Shield, label: 'Admin Panel' },
  { path: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar({ unreadAlerts = 0, isOpen = false, onClose }) {
  const [collapsed, setCollapsed] = useState(false);
  const { user } = useAuth();
  
  const role = user?.role || 'admin';
  const visibleNavItems = navItems.filter(item => {
    if (role === 'admin') return true;
    return item.label === 'Dashboard' || item.label === 'Settings';
  });

  if (user?.superadmin) {
    // Check if it already has Access Control so we don't duplicate on re-renders
    if (!visibleNavItems.find(i => i.label === 'Access Control')) {
      visibleNavItems.push({ path: '/access', icon: ShieldCheck, label: 'Access Control' });
    }
  }

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => onClose?.()}
        />
      )}

      <aside className={`fixed left-0 top-0 h-full z-50 flex flex-col transition-all duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
        ${collapsed ? 'w-20' : 'w-64'} 
        bg-dark-950/95 dark:bg-dark-950/95 backdrop-blur-xl border-r border-white/5
        lg:relative lg:z-auto`}>
        
        {/* Logo */}
        <div className="flex items-center justify-between gap-3 p-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center flex-shrink-0">
              <Activity className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <div className="animate-fade-in">
                <h1 className="text-sm font-bold text-white tracking-tight">Road Monitor</h1>
                <p className="text-[10px] text-gray-500 font-medium">AIoT Smart System</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onClose?.()}
            className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const NavIcon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => onClose?.()}
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'nav-link-active' : 'nav-link-inactive'} ${collapsed ? 'justify-center px-3' : ''}`
                }
              >
                <NavIcon className="w-5 h-5 flex-shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Alerts indicator */}
        {unreadAlerts > 0 && (
          <div className={`mx-3 mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 ${collapsed ? 'text-center' : ''}`}>
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-red-400 flex-shrink-0" />
              {!collapsed && (
                <span className="text-xs text-red-400 font-medium">{unreadAlerts} unread alerts</span>
              )}
            </div>
          </div>
        )}

        {!collapsed && (
          <div className="mx-3 mb-2 flex gap-2">
            <a href="/overview" className="flex-1 text-center py-1.5 rounded-lg text-[11px] font-medium bg-white/5 text-gray-400 hover:text-white border border-white/5 transition-colors">
              Overview
            </a>
            <a href="/demo" className="flex-1 text-center py-1.5 rounded-lg text-[11px] font-medium bg-teal-500/10 text-teal-400 hover:bg-teal-500/20 border border-teal-500/20 transition-colors">
              Demo Deck
            </a>
          </div>
        )}

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex items-center justify-center p-3 border-t border-white/5 text-gray-500 hover:text-gray-300 transition-colors"
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </button>
      </aside>
    </>
  );
}
