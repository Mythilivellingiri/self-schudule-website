import React from 'react';
import { useGetWeeklyAnalytics } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts';
import { Flame, BrainCircuit, Target, Trophy } from 'lucide-react';
import { format, parseISO } from 'date-fns';

export function Analytics() {
  const { data: weeklyData, isLoading } = useGetWeeklyAnalytics({
    query: { queryKey: ['analytics', 'weekly'] }
  });

  const stats = [
    { label: "Deep Work Hours", value: "14.2h", icon: BrainCircuit, color: "text-primary", bg: "bg-primary/10" },
    { label: "Current Streak", value: "12 Days", icon: Flame, color: "text-accent", bg: "bg-accent/10" },
    { label: "Tasks Completed", value: "24", icon: Target, color: "text-green-500", bg: "bg-green-500/10" },
    { label: "Productivity Score", value: "92%", icon: Trophy, color: "text-secondary", bg: "bg-secondary/10" },
  ];

  const chartData = weeklyData?.map(d => ({
    name: d.day_name.substring(0, 3),
    focus: d.focus_hours,
    study: d.study_hours,
    fullDate: d.date
  })) || [];

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Performance Analytics</h1>
        <p className="text-muted-foreground">Track your study habits and build momentum.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i} className="border-border/50">
            <CardContent className="p-6 flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl ${stat.bg} ${stat.color} flex items-center justify-center shrink-0`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                <h3 className="text-2xl font-bold">{stat.value}</h3>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Focus Hours (Last 7 Days)</CardTitle>
            <CardDescription>Actual time spent in deep work sessions.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">Loading chart...</div>
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                    />
                    <RechartsTooltip 
                      cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-popover border border-border shadow-md rounded-lg p-3">
                              <p className="font-semibold text-sm mb-1">{format(parseISO(payload[0].payload.fullDate), 'MMM d, yyyy')}</p>
                              <div className="flex items-center gap-2 text-primary">
                                <div className="w-2 h-2 rounded-full bg-primary" />
                                <span className="font-medium">{payload[0].value} hours</span>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="focus" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill="hsl(var(--primary))" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Time Distribution</CardTitle>
            <CardDescription>Where your focus goes.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {[
                { name: 'Computer Science', percent: 45, color: 'bg-primary' },
                { name: 'Calculus', percent: 30, color: 'bg-secondary' },
                { name: 'Physics', percent: 15, color: 'bg-accent' },
                { name: 'Literature', percent: 10, color: 'bg-green-500' }
              ].map((item, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{item.name}</span>
                    <span className="text-muted-foreground">{item.percent}%</span>
                  </div>
                  <div className="h-2 w-full bg-muted overflow-hidden rounded-full">
                    <div className={`h-full ${item.color}`} style={{ width: `${item.percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
