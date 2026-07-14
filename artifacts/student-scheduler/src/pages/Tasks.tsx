import React, { useState } from 'react';
import { useGetTasks, useCreateTask, useGetCourses, useDeleteTask, useAutoScheduleTask, useUpdateTask } from '@workspace/api-client-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Sparkles, Loader2, Calendar as CalIcon, Clock, BookOpen, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQueryClient } from '@tanstack/react-query';

export function Tasks() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'pending' | 'completed'>('pending');
  const [isAddOpen, setIsAddOpen] = useState(false);
  
  const { data: tasks, isLoading } = useGetTasks({ status: filter as any }, {
    query: { queryKey: ['tasks', filter] }
  });
  
  const { data: courses } = useGetCourses();
  
  const createTaskMutation = useCreateTask();
  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();
  const autoScheduleMutation = useAutoScheduleTask();

  const [newTask, setNewTask] = useState({
    title: '',
    course_id: '',
    due_date: '',
    estimated_hours: ''
  });

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createTaskMutation.mutateAsync({
        data: {
          title: newTask.title,
          course_id: newTask.course_id ? parseInt(newTask.course_id) : null,
          due_date: newTask.due_date || null,
          estimated_hours: newTask.estimated_hours ? parseFloat(newTask.estimated_hours) : null,
          priority: 'medium'
        }
      });
      toast.success('Task created');
      setIsAddOpen(false);
      setNewTask({ title: '', course_id: '', due_date: '', estimated_hours: '' });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    } catch (err: any) {
      toast.error(err.message || 'Failed to create task');
    }
  };

  const handleToggleStatus = async (task: any) => {
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      await updateTaskMutation.mutateAsync({
        id: task.id,
        data: { status: newStatus }
      });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    } catch (err: any) {
      toast.error(err.message || 'Failed to update task');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteTaskMutation.mutateAsync({ id });
      toast.success('Task deleted');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete task');
    }
  };

  const handleAutoSchedule = async (id: number) => {
    try {
      await autoScheduleMutation.mutateAsync({ id });
      toast.success('Task scheduled by AI! Check your calendar.');
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    } catch (err: any) {
      toast.error(err.message || 'Auto-scheduling failed');
    }
  };

  return (
    <div className="max-w-5xl mx-auto animate-in fade-in duration-500">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-1">Assignments</h1>
          <p className="text-muted-foreground">Track and schedule your coursework.</p>
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> New Task
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Assignment</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateTask} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="title">Task Title</Label>
                <Input 
                  id="title" 
                  required 
                  value={newTask.title} 
                  onChange={e => setNewTask({...newTask, title: e.target.value})} 
                  placeholder="e.g. Read Chapters 4-5" 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="course">Course</Label>
                <Select value={newTask.course_id} onValueChange={v => setNewTask({...newTask, course_id: v})}>
                  <SelectTrigger id="course">
                    <SelectValue placeholder="Select course (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {courses?.map(c => (
                      <SelectItem key={c.id} value={c.id.toString()}>{c.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="due">Due Date</Label>
                  <Input 
                    id="due" 
                    type="date" 
                    value={newTask.due_date} 
                    onChange={e => setNewTask({...newTask, due_date: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hours">Est. Hours</Label>
                  <Input 
                    id="hours" 
                    type="number" 
                    step="0.5" 
                    placeholder="e.g. 2.5"
                    value={newTask.estimated_hours} 
                    onChange={e => setNewTask({...newTask, estimated_hours: e.target.value})} 
                  />
                </div>
              </div>
              <Button type="submit" className="w-full mt-4" disabled={createTaskMutation.isPending}>
                {createTaskMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Task'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </header>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as any)} className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="pending">To Do</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>

        <div className="space-y-4">
          {isLoading ? (
            <div className="py-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : tasks?.length === 0 ? (
            <div className="text-center py-20 bg-card border border-dashed rounded-xl">
              <BookOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground">No tasks found</h3>
              <p className="text-muted-foreground mt-1">Enjoy your free time!</p>
            </div>
          ) : (
            tasks?.map(task => (
              <Card key={task.id} className={`transition-all ${task.status === 'completed' ? 'opacity-60 bg-muted/50' : 'hover:border-primary/50'}`}>
                <CardContent className="p-5 flex flex-col sm:flex-row gap-4">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="mt-1">
                      <Checkbox 
                        checked={task.status === 'completed'} 
                        onCheckedChange={() => handleToggleStatus(task)}
                        className="w-5 h-5 rounded-full"
                      />
                    </div>
                    <div className="flex-1">
                      <h3 className={`text-lg font-semibold ${task.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>
                        {task.title}
                      </h3>
                      
                      <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-muted-foreground">
                        {task.course_title && (
                          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-muted">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: task.course_color || '#666' }} />
                            {task.course_title}
                          </div>
                        )}
                        
                        {task.due_date && (
                          <div className={`flex items-center gap-1.5 ${task.status !== 'completed' && new Date(task.due_date) < new Date() ? 'text-destructive font-medium' : ''}`}>
                            <CalIcon className="w-4 h-4" />
                            {format(parseISO(task.due_date), 'MMM d, yyyy')}
                          </div>
                        )}
                        
                        {task.estimated_hours && (
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-4 h-4" />
                            {task.estimated_hours}h est.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 sm:self-center ml-9 sm:ml-0 pt-2 sm:pt-0 border-t sm:border-0 border-border">
                    {task.status !== 'completed' && !task.ai_scheduled && task.estimated_hours && (
                      <Button 
                        variant="secondary" 
                        size="sm" 
                        className="text-secondary hover:bg-secondary hover:text-white"
                        onClick={() => handleAutoSchedule(task.id)}
                        disabled={autoScheduleMutation.isPending}
                      >
                        <Sparkles className="w-4 h-4 mr-1.5" /> Auto-Schedule
                      </Button>
                    )}
                    
                    {task.ai_scheduled && task.status !== 'completed' && (
                      <div className="text-xs bg-primary/10 text-primary px-3 py-1.5 rounded-md font-medium flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Scheduled
                      </div>
                    )}
                    
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => handleDelete(task.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </Tabs>
    </div>
  );
}
