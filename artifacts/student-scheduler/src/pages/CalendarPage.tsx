import React, { useState } from 'react';
import { useGetCalendarEvents } from '@workspace/api-client-react';
import { format, startOfWeek, endOfWeek, addDays, isSameDay, parseISO } from 'date-fns';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Calendar as CalIcon } from 'lucide-react';

export function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const startDate = startOfWeek(currentDate, { weekStartsOn: 1 }); // Monday
  const endDate = endOfWeek(currentDate, { weekStartsOn: 1 });

  const { data: events, isLoading } = useGetCalendarEvents({
    start_date: format(startDate, 'yyyy-MM-dd'),
    end_date: format(endDate, 'yyyy-MM-dd')
  }, {
    query: {
      queryKey: ['calendar-events', format(startDate, 'yyyy-MM-dd')],
    }
  });

  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(startDate, i));
  const hours = Array.from({ length: 14 }).map((_, i) => i + 8); // 8 AM to 9 PM

  const nextWeek = () => setCurrentDate(addDays(currentDate, 7));
  const prevWeek = () => setCurrentDate(addDays(currentDate, -7));
  const today = () => setCurrentDate(new Date());

  const getEventsForDay = (day: Date) => {
    if (!events) return [];
    return events.filter(e => {
      try {
        return isSameDay(parseISO(e.start_time), day);
      } catch {
        return false;
      }
    });
  };

  const getEventStyle = (event: any) => {
    try {
      const start = parseISO(event.start_time);
      const end = parseISO(event.end_time);
      
      const startHour = start.getHours() + start.getMinutes() / 60;
      const endHour = end.getHours() + end.getMinutes() / 60;
      
      const top = Math.max(0, (startHour - 8) * 60); // 60px per hour, starting at 8 AM
      const height = Math.max(20, (endHour - startHour) * 60);
      
      return {
        top: `${top}px`,
        height: `${height}px`,
        backgroundColor: event.color || 'var(--primary)',
      };
    } catch {
      return { display: 'none' };
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col animate-in fade-in duration-500">
      <header className="flex items-center justify-between mb-6 shrink-0">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <CalIcon className="w-6 h-6 text-primary" />
          Schedule
        </h1>
        
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={today}>Today</Button>
          <div className="flex items-center gap-2 bg-card border border-border rounded-lg p-1">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prevWeek}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium min-w-[140px] text-center">
              {format(startDate, 'MMM d')} - {format(endDate, 'MMM d, yyyy')}
            </span>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={nextWeek}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <Card className="flex-1 flex flex-col overflow-hidden bg-card/50">
        {/* Header Row */}
        <div className="flex border-b border-border bg-card shrink-0">
          <div className="w-16 shrink-0 border-r border-border" /> {/* Time column header */}
          {weekDays.map(day => (
            <div key={day.toString()} className="flex-1 text-center py-3 border-r border-border last:border-r-0">
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                {format(day, 'EEE')}
              </div>
              <div className={isSameDay(day, new Date()) ? 'text-primary font-bold text-xl mt-1' : 'text-xl font-medium mt-1'}>
                {format(day, 'd')}
              </div>
            </div>
          ))}
        </div>

        {/* Grid Body */}
        <div className="flex-1 overflow-y-auto relative">
          <div className="flex min-h-[840px]"> {/* 14 hours * 60px */}
            {/* Time labels */}
            <div className="w-16 shrink-0 border-r border-border relative bg-card/50">
              {hours.map(hour => (
                <div key={hour} className="absolute w-full text-right pr-2 text-xs text-muted-foreground -mt-2" style={{ top: `${(hour - 8) * 60}px` }}>
                  {hour > 12 ? `${hour - 12} PM` : hour === 12 ? '12 PM' : `${hour} AM`}
                </div>
              ))}
            </div>

            {/* Day columns */}
            {weekDays.map(day => (
              <div key={day.toString()} className="flex-1 border-r border-border last:border-r-0 relative">
                {/* Grid lines */}
                {hours.map(hour => (
                  <div key={hour} className="absolute w-full border-b border-border/50" style={{ top: `${(hour - 8) * 60}px`, height: '60px' }} />
                ))}
                
                {/* Events */}
                {!isLoading && getEventsForDay(day).map(event => (
                  <div 
                    key={event.id}
                    className="absolute left-1 right-1 rounded-md p-2 text-xs overflow-hidden shadow-sm hover:shadow-md transition-shadow cursor-pointer text-white"
                    style={getEventStyle(event)}
                  >
                    <div className="font-bold truncate">{event.title}</div>
                    <div className="opacity-90 truncate">{format(parseISO(event.start_time), 'HH:mm')} - {format(parseISO(event.end_time), 'HH:mm')}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
