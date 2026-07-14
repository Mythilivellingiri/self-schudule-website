import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useParams } from 'wouter';
import { useGetSession, useStartFocus, useCompleteFocus, useGetSettings } from '@workspace/api-client-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Square, Check, X, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export function FocusMode() {
  const { sessionId } = useParams();
  const [, setLocation] = useLocation();
  const parsedSessionId = parseInt(sessionId || '0');

  const { data: session, isLoading } = useGetSession(parsedSessionId, {
    query: { enabled: !!parsedSessionId, queryKey: ['session', parsedSessionId] }
  });
  
  const { data: settings } = useGetSettings();
  
  const startFocusMutation = useStartFocus();
  const completeFocusMutation = useCompleteFocus();

  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 min default
  const [isActive, setIsActive] = useState(false);
  const [focusSessionId, setFocusSessionId] = useState<number | null>(null);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Init timer when settings load
  useEffect(() => {
    if (settings && !isActive && timeLeft === 25 * 60) {
      setTimeLeft(settings.pomodoro_duration * 60);
    }
  }, [settings, isActive, timeLeft]);

  // Timer logic
  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      if (timerRef.current) clearInterval(timerRef.current);
      toast.success('Time is up! Great focus session.');
      // Play a chime sound if possible
      try {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audio.play();
      } catch (e) {
        // Ignore audio errors
      }
    }
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, timeLeft]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleStart = async () => {
    if (!focusSessionId && session) {
      try {
        const result = await startFocusMutation.mutateAsync({
          data: { study_session_id: session.id, duration_minutes: settings?.pomodoro_duration || 25 }
        });
        setFocusSessionId(result.id);
      } catch (e) {
        console.error(e);
      }
    }
    setIsActive(true);
  };

  const handlePause = () => {
    setIsActive(false);
  };

  const handleComplete = async () => {
    setIsActive(false);
    if (focusSessionId) {
      try {
        await completeFocusMutation.mutateAsync({
          id: focusSessionId,
          data: {} // Empty body required by API schema or generated client if applicable
        });
        toast.success('Focus session logged.');
        setLocation('/dashboard');
      } catch (e: any) {
        toast.error(e.message || 'Failed to complete session');
      }
    } else {
      setLocation('/dashboard');
    }
  };

  const handleCancel = () => {
    setIsActive(false);
    setLocation('/dashboard');
  };

  // Calculate progress circle
  const totalSeconds = (settings?.pomodoro_duration || 25) * 60;
  const progress = 1 - (timeLeft / totalSeconds);
  const radius = 140;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - progress * circumference;

  if (isLoading) return <div className="h-screen bg-background flex items-center justify-center">Loading...</div>;
  if (!session) return <div className="h-screen bg-background flex items-center justify-center">Session not found</div>;

  return (
    <div className="h-screen w-full bg-background flex flex-col items-center justify-center relative overflow-hidden">
      {/* Dynamic animated background */}
      <div className="absolute inset-0 bg-gradient-to-br from-background to-primary/10 -z-10" />
      {isActive && (
        <motion.div 
          className="absolute inset-0 bg-primary/5 -z-10"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {/* Top Banner for Blocker */}
      {settings?.distraction_blocker_enabled && (
        <div className="absolute top-0 left-0 w-full bg-secondary/90 text-white py-2 text-center text-sm font-medium flex items-center justify-center gap-2 z-10 shadow-md">
          <ShieldAlert className="w-4 h-4" /> Distraction Blocker Active
        </div>
      )}

      <div className="text-center z-10 w-full max-w-md px-6">
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-12"
        >
          <div 
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium mb-4"
            style={{ backgroundColor: `${session.course_color || 'var(--primary)'}20`, color: session.course_color || 'var(--primary)' }}
          >
            {session.task_title}
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">
            {session.title || 'Focus Session'}
          </h1>
          <p className="text-muted-foreground mt-2">
            Part {session.part_number} of {session.total_parts}
          </p>
        </motion.div>

        {/* Timer Circle */}
        <div className="relative w-[320px] h-[320px] mx-auto mb-16 flex items-center justify-center">
          <svg className="absolute inset-0 w-full h-full -rotate-90 transform" viewBox="0 0 320 320">
            {/* Background circle */}
            <circle
              cx="160"
              cy="160"
              r={radius}
              className="stroke-muted/30"
              strokeWidth="12"
              fill="none"
            />
            {/* Progress circle */}
            <motion.circle
              cx="160"
              cy="160"
              r={radius}
              className="stroke-primary"
              strokeWidth="12"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={circumference}
              animate={{ strokeDashoffset }}
              transition={{ duration: 1, ease: "linear" }}
            />
          </svg>
          <div className="relative z-10 text-7xl font-bold tabular-nums tracking-tighter text-foreground">
            {formatTime(timeLeft)}
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-6">
          {timeLeft === 0 ? (
            <Button size="lg" className="w-full h-16 text-xl rounded-2xl bg-green-600 hover:bg-green-700" onClick={handleComplete}>
              <Check className="w-6 h-6 mr-2" /> Mark Complete
            </Button>
          ) : (
            <>
              {isActive ? (
                <Button size="lg" variant="outline" className="w-20 h-20 rounded-full border-2" onClick={handlePause}>
                  <Pause className="w-8 h-8 text-foreground" />
                </Button>
              ) : (
                <Button size="lg" className="w-20 h-20 rounded-full shadow-lg hover:scale-105 transition-transform" onClick={handleStart}>
                  <Play className="w-8 h-8 ml-2" />
                </Button>
              )}
              
              <AnimatePresence>
                {!isActive && timeLeft !== totalSeconds && (
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                  >
                    <Button size="lg" variant="destructive" className="w-20 h-20 rounded-full" onClick={handleComplete}>
                      <Square className="w-6 h-6" fill="currentColor" />
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>
        
        <Button variant="ghost" className="mt-8 text-muted-foreground hover:text-foreground" onClick={handleCancel}>
          <X className="w-4 h-4 mr-2" /> Exit without saving
        </Button>
      </div>
    </div>
  );
}
