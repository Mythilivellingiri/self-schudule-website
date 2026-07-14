import React, { useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { 
  LayoutDashboard, 
  Calendar as CalendarIcon, 
  CheckSquare, 
  BarChart2, 
  Settings,
  LogOut,
  GraduationCap
} from 'lucide-react';
import { useGetMe, useLogout } from '@workspace/api-client-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  
  const { data: user, isLoading, isError } = useGetMe({
    query: {
      retry: false
    }
  });

  const logoutMutation = useLogout();

  useEffect(() => {
    // If not authenticated, go to auth
    if (!isLoading && isError) {
      setLocation('/auth');
    } else if (!isLoading && user) {
      if (!user.onboarding_complete && location !== '/onboarding') {
        setLocation('/onboarding');
      }
    }
  }, [user, isLoading, isError, location, setLocation]);

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync(undefined);
      localStorage.removeItem('studyflow_token');
      setLocation('/auth');
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/calendar', label: 'Calendar', icon: CalendarIcon },
    { href: '/tasks', label: 'Tasks', icon: CheckSquare },
    { href: '/analytics', label: 'Analytics', icon: BarChart2 },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-sidebar border-r border-sidebar-border flex flex-col justify-between hidden md:flex shrink-0">
        <div className="p-6">
          <Link href="/dashboard" className="flex items-center gap-3 text-primary mb-8 font-bold text-xl tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            StudyFlow
          </Link>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = location === item.href;
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer relative",
                      isActive 
                        ? "text-primary-foreground bg-primary shadow-md" 
                        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    )}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    {item.label}
                    {isActive && (
                      <motion.div 
                        layoutId="sidebar-active"
                        className="absolute inset-0 border-2 border-primary rounded-lg -z-10"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      />
                    )}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-6 border-t border-sidebar-border">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-secondary/20 border border-secondary flex items-center justify-center text-secondary-foreground font-bold shrink-0 overflow-hidden">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                user?.name?.charAt(0).toUpperCase() || 'U'
              )}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate text-sidebar-foreground">{user?.name}</p>
              <p className="text-xs text-muted-foreground truncate">{user?.institution || 'Student'}</p>
            </div>
          </div>
          
          <Button 
            variant="ghost" 
            className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10" 
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
          >
            <LogOut className="w-4 h-4 mr-2" />
            {logoutMutation.isPending ? 'Logging out...' : 'Log Out'}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-background flex flex-col relative">
        <div className="md:hidden p-4 border-b border-border flex items-center justify-between shrink-0 bg-card">
          <Link href="/dashboard" className="flex items-center gap-2 text-primary font-bold">
            <GraduationCap className="w-5 h-5" />
            StudyFlow
          </Link>
          <Button variant="ghost" size="icon" onClick={() => document.getElementById('mobile-menu')?.classList.toggle('hidden')}>
            <LayoutDashboard className="w-5 h-5" />
          </Button>
        </div>
        
        {/* Mobile menu - simplified for now */}
        <div id="mobile-menu" className="hidden md:hidden absolute top-[65px] left-0 right-0 bg-card border-b border-border z-50 p-4 space-y-2">
          {navItems.map(item => (
            <Link key={item.href} href={item.href}>
              <div className="flex items-center gap-3 p-3 rounded-md hover:bg-accent text-sm font-medium">
                <item.icon className="w-4 h-4" />
                {item.label}
              </div>
            </Link>
          ))}
          <Button variant="ghost" className="w-full justify-start text-destructive" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" /> Log Out
          </Button>
        </div>

        <div className="flex-1 p-6 md:p-10 max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
