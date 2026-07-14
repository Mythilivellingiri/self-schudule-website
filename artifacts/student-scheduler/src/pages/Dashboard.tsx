import React from 'react';
import { useGetMe, useGetSessions, useGetTasks, useGetAnalyticsSummary } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, CheckCircle2, Circle, Flame, Calendar, Clock, BookOpen } from 'lucide-react';
import { format, isToday, parseISO } from 'date-fns';
import { useLocation } from 'wouter';
import { Progress } from '@/components/ui/progress';

export function Dashboard() {
  const [, setLocation] = useLocation();
  const { data: user } = useGetMe();
  const { data: summary } = useGetAnalyticsSummary();
  
  // Get today's sessions
  const { data: sessions } = useGetSessions({
    query: {
      queryKey: ['sessions', 'today'],
    }
  });

  // Get pending tasks
  const { data: tasks } = useGetTasks({
    query: {
      queryKey: ['tasks', 'pending'],
    }
  });

  const todaySessions = sessions?.filter(s => {
    try {
      return isToday(parseISO(s.start_time));
    } catch {
      return false; // Fallback
    }
  }) || [];

  const pendingTasks = tasks?.filter(t => t.status !== 'completed') || [];

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-1">
            {greeting()}, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-muted-foreground">
            {format(new Date(), 'EEEE, MMMM do')}
          </p>
        </div>
        
        {summary && (
          <div className="flex gap-4">
            <div className="bg-card border border-border rounded-lg px-4 py-2 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-accent/20 text-accent flex items-center justify-center">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Streak</div>
                <div className="font-bold">{summary.streak_days} days</div>
              </div>
            </div>
            <div className="bg-card border border-border rounded-lg px-4 py-2 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Focus Today</div>
                <div className="font-bold">{summary.focus_hours_today.toFixed(1)}h</div>
              </div>
            </div>
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" /> Today's Schedule
            </h2>
            <Button variant="outline" size="sm" onClick={() => setLocation('/calendar')}>
              View Full Week
            </Button>
          </div>

          <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
            {todaySessions.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground">
                <BookOpen className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-lg font-medium text-foreground">Your day is clear</p>
                <p>No study sessions scheduled for today.</p>
                <Button className="mt-6" variant="secondary" onClick={() => setLocation('/tasks')}>
                  Schedule a Task
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {todaySessions.map(session => (
                  <div key={session.id} className="p-4 hover:bg-muted/30 transition-colors flex items-center gap-4">
                    <div className="w-20 text-right shrink-0">
                      <div className="font-bold">{format(parseISO(session.start_time), 'HH:mm')}</div>
                      <div className="text-xs text-muted-foreground">{session.duration_minutes}m</div>
                    </div>
                    
                    <div className="w-2 h-12 rounded-full" style={{ backgroundColor: session.course_color || 'var(--primary)' }} />
                    
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold truncate text-lg">{session.task_title || session.title}</h4>
                      <div className="text-sm text-muted-foreground flex items-center gap-2">
                        <span>Part {session.part_number} of {session.total_parts}</span>
                        {session.status === 'completed' && (
                          <span className="text-green-500 font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Done
                          </span>
                        )}
                      </div>
                    </div>
                    
                    {session.status !== 'completed' && (
                      <Button onClick={() => setLocation(`/focus/${session.id}`)} className="shrink-0 gap-2">
                        <Play className="w-4 h-4" /> Focus
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-primary" /> Up Next
            </h2>
            <Button variant="ghost" size="sm" onClick={() => setLocation('/tasks')}>
              All Tasks
            </Button>
          </div>

          <div className="space-y-4">
            {pendingTasks.slice(0, 5).map(task => (
              <Card key={task.id} className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => setLocation('/tasks')}>
                <CardContent className="p-4 flex gap-3">
                  <div className="mt-0.5">
                    <Circle className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm truncate">{task.title}</h4>
                    {task.course_title && (
                      <div className="flex items-center gap-2 mt-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: task.course_color || 'var(--primary)' }} />
                        <span className="text-xs text-muted-foreground truncate">{task.course_title}</span>
                      </div>
                    )}
                    {task.due_date && (
                      <div className="text-xs text-destructive font-medium mt-1">
                        Due {format(parseISO(task.due_date), 'MMM d')}
                      </div>
                    )}
                    {task.sessions_count > 0 && (
                      <div className="mt-3 space-y-1">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Progress</span>
                          <span>{task.sessions_completed}/{task.sessions_count} sessions</span>
                        </div>
                        <Progress value={(task.sessions_completed / task.sessions_count) * 100} className="h-1.5" />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {pendingTasks.length === 0 && (
              <div className="p-8 border border-dashed border-border rounded-xl text-center text-muted-foreground">
                <p>All caught up!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
