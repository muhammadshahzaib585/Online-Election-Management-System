import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { useToastStore } from '../../stores/toastStore';
import { 
  LayoutDashboard, FileCheck, ShieldAlert, LogOut, Sun, Moon, Bell, Menu, X, User,
  CheckSquare, History, Settings, CheckCircle2, AlertTriangle, Info, XCircle
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { profile, signOut } = useAuthStore();
  const { notifications, unreadCount, fetchNotifications, markAllAsRead, markAsRead } = useNotificationStore();
  const { showToast } = useToastStore();
  
  const navigate = useNavigate();
  const location = useLocation();

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || 
      (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  // Sync theme
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Fetch notifications
  useEffect(() => {
    if (profile?.id) {
      fetchNotifications(profile.id);
      
      // Setup polling or replication in real Supabase
      const interval = setInterval(() => {
        fetchNotifications(profile.id);
      }, 30000);
      return () => clearInterval(interval);
    }
  }, [profile?.id]);

  const handleLogout = async () => {
    await signOut();
    showToast('Logged Out', 'You have been signed out.', 'info');
    navigate('/login');
  };

  // Nav Items based on Role
  const getNavItems = () => {
    if (!profile) return [];
    
    if (profile.role === 'super_admin') {
      return [
        { label: 'Overview', path: '/admin/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
        { label: 'Requests', path: '/admin/requests', icon: <FileCheck className="w-5 h-5" /> },
        { label: 'Audit Logs', path: '/admin/audit-logs', icon: <History className="w-5 h-5" /> },
      ];
    }
    
    if (profile.role === 'creator') {
      return [
        { label: 'Dashboard', path: '/creator/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
        { label: 'Create Election', path: '/creator/elections/new', icon: <CheckSquare className="w-5 h-5" /> },
      ];
    }
    
    // Voter
    return [
      { label: 'My Elections', path: '/voter/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    ];
  };

  const navItems = getNavItems();

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'error': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      default: return <Info className="w-4 h-4 text-indigo-500" />;
    }
  };

  return (
    <div className="min-h-screen flex bg-brandBg-light dark:bg-brandBg-dark text-slate-800 dark:text-slate-100">
      
      {/* SIDEBAR - DESKTOP */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-brandSurface-dark border-r border-slate-100 dark:border-brandBorder-dark fixed h-full z-20">
        <div className="p-6 flex items-center justify-between border-b border-slate-50 dark:border-brandBorder-dark">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">
              E
            </div>
            <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-350 bg-clip-text text-transparent">
              SECURE VOTE
            </span>
          </Link>
        </div>

        {/* Navigation links */}
        <nav className="flex-grow p-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-150",
                location.pathname === item.path
                  ? "bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 shadow-sm shadow-indigo-50/50"
                  : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* User profile footer */}
        <div className="p-4 border-t border-slate-50 dark:border-brandBorder-dark">
          <div className="flex items-center gap-3 p-2">
            <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-950/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold uppercase">
              {profile?.full_name?.charAt(0) || 'U'}
            </div>
            <div className="flex-grow overflow-hidden">
              <h4 className="text-xs font-bold truncate dark:text-white">{profile?.full_name}</h4>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium capitalize mt-0.5">{profile?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 mt-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/10 rounded-xl font-semibold text-xs transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MOBILE BOTTOM NAVIGATION (for Voter dashboard) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-brandSurface-dark border-t border-slate-100 dark:border-brandBorder-dark z-30 flex justify-around p-2 shadow-lg">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-1 px-3 rounded-lg text-xs font-medium transition-all",
              location.pathname === item.path
                ? "text-indigo-600 dark:text-indigo-400"
                : "text-slate-400 dark:text-slate-500"
            )}
          >
            {item.icon}
            <span className="text-[10px]">{item.label}</span>
          </Link>
        ))}
        <button
          onClick={handleLogout}
          className="flex flex-col items-center justify-center gap-1 py-1 px-3 text-red-500"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-[10px]">Sign Out</span>
        </button>
      </nav>

      {/* MAIN CONTAINER */}
      <div className="flex-grow flex flex-col md:pl-64 min-h-screen pb-16 md:pb-0">
        
        {/* TOP NAVBAR */}
        <header className="bg-white dark:bg-brandSurface-dark border-b border-slate-150 border-slate-100 dark:border-brandBorder-dark h-16 px-4 md:px-8 flex items-center justify-between sticky top-0 z-10">
          
          {/* Left: Mobile hamburger menu toggle */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400 capitalize hidden sm:block">
              {profile?.organization || 'Personal workspace'}
            </div>
          </div>

          {/* Right: Dark mode, Notifications, Profile avatar */}
          <div className="flex items-center gap-3">
            
            {/* Theme Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-350 transition-colors shadow-sm"
              title="Toggle Dark Mode"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-350 transition-colors shadow-sm"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold border-2 border-white dark:border-brandSurface-dark">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {notifDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setNotifDropdownOpen(false)} />
                  <div className="absolute right-0 mt-3 w-80 bg-white dark:bg-brandSurface-dark border border-slate-100 dark:border-brandBorder-dark rounded-2xl shadow-xl z-30 p-4 animate-page-enter">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-50 dark:border-slate-800/60">
                      <h4 className="text-sm font-bold dark:text-white">Notifications</h4>
                      {unreadCount > 0 && (
                        <button
                          onClick={() => {
                            if (profile?.id) markAllAsRead(profile.id);
                          }}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 transition-colors"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="mt-3 max-h-64 overflow-y-auto space-y-3">
                      {notifications.length === 0 ? (
                        <div className="text-center py-6 text-slate-400 dark:text-slate-500 text-xs">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.slice(0, 5).map((n) => (
                          <div 
                            key={n.id}
                            onClick={() => {
                              markAsRead(n.id);
                              setNotifDropdownOpen(false);
                            }}
                            className={cn(
                              "flex gap-3 p-2 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors",
                              !n.is_read && "bg-slate-50/50 dark:bg-slate-800/10"
                            )}
                          >
                            <div className="mt-0.5">{getNotificationIcon(n.type)}</div>
                            <div className="flex-grow">
                              <h5 className={cn("text-xs font-semibold dark:text-slate-200", !n.is_read && "font-bold text-indigo-600 dark:text-indigo-400")}>
                                {n.title}
                              </h5>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{n.body}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {notifications.length > 5 && (
                      <div className="mt-3 pt-3 border-t border-slate-50 dark:border-slate-800/60 text-center">
                        <Link
                          to="/notifications"
                          onClick={() => setNotifDropdownOpen(false)}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                        >
                          View all notifications
                        </Link>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* User Profile Avatar Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold border border-indigo-200/20 shadow-sm cursor-pointer"
              >
                {profile?.full_name?.charAt(0) || 'U'}
              </button>

              {profileDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setProfileDropdownOpen(false)} />
                  <div className="absolute right-0 mt-3 w-48 bg-white dark:bg-brandSurface-dark border border-slate-100 dark:border-brandBorder-dark rounded-2xl shadow-xl z-30 p-2 py-3 animate-page-enter">
                    <div className="px-4 py-2 border-b border-slate-50 dark:border-slate-800/60 mb-2">
                      <p className="text-xs font-bold truncate dark:text-white">{profile?.full_name}</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 capitalize">{profile?.role}</p>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/15 rounded-xl transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </>
              )}
            </div>

          </div>
        </header>

        {/* MAIN BODY AREA */}
        <main className="flex-grow p-4 md:p-8 overflow-y-auto max-w-[1280px] w-full mx-auto animate-page-enter">
          {children}
        </main>
      </div>

      {/* MOBILE SIDEBAR DRAWEROVERLAY */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative flex flex-col w-64 bg-white dark:bg-brandSurface-dark h-full p-6 animate-page-enter shadow-2xl z-50">
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-50 dark:border-slate-800">
              <span className="font-bold text-indigo-600 dark:text-indigo-400">Navigation</span>
              <button onClick={() => setSidebarOpen(false)} className="p-1 rounded-lg text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <nav className="flex-grow space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all",
                    location.pathname === item.path
                      ? "bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400"
                      : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>

            <div className="pt-4 border-t border-slate-50 dark:border-slate-800">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/15 rounded-xl font-semibold text-xs transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
