import React from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { GraduationCap, ArrowRight, Clock, Target, CheckCircle2, CalendarDays } from 'lucide-react';
import { useGetMe } from '@workspace/api-client-react';

export function Landing() {
  const [, setLocation] = useLocation();
  const { data: user, isLoading } = useGetMe({ query: { retry: false } });

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.6, ease: "easeOut" }
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-primary">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground">
              <GraduationCap className="w-5 h-5" />
            </div>
            StudyFlow
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-primary transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-primary transition-colors">How it Works</a>
            <a href="#testimonials" className="hover:text-primary transition-colors">Testimonials</a>
          </nav>
          <div className="flex items-center gap-4">
            {!isLoading && user ? (
              <Button onClick={() => setLocation('/dashboard')}>
                Go to Dashboard <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <>
                <Button variant="ghost" className="hidden sm:flex" onClick={() => setLocation('/auth')}>
                  Log In
                </Button>
                <Button onClick={() => setLocation('/auth')}>
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 md:pt-48 md:pb-32 px-6 relative">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-secondary/20 rounded-full blur-3xl -z-10 pointer-events-none mix-blend-screen" />
        
        <motion.div 
          className="max-w-4xl mx-auto text-center space-y-8"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div variants={itemVariants} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            The ultimate command center for students
          </motion.div>
          
          <motion.h1 variants={itemVariants} className="text-5xl md:text-7xl font-extrabold tracking-tight text-foreground">
            Own your time.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
              Master your studies.
            </span>
          </motion.h1>
          
          <motion.p variants={itemVariants} className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            StudyFlow combines your class schedule, task manager, and focus timer into one precision instrument built specifically for academic life.
          </motion.p>
          
          <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
            <Button size="lg" className="w-full sm:w-auto text-lg h-14 px-8" onClick={() => setLocation('/auth')}>
              Start for Free
            </Button>
            <Button size="lg" variant="outline" className="w-full sm:w-auto text-lg h-14 px-8 border-border">
              View Demo
            </Button>
          </motion.div>
        </motion.div>
      </section>

      {/* Mockup Preview Section */}
      <section className="px-6 pb-32">
        <motion.div 
          initial={{ y: 40, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="max-w-6xl mx-auto rounded-2xl border border-border bg-card shadow-2xl overflow-hidden relative"
        >
          <div className="h-12 border-b border-border bg-muted/30 flex items-center px-4 gap-2">
            <div className="flex gap-2">
              <div className="w-3 h-3 rounded-full bg-destructive/80" />
              <div className="w-3 h-3 rounded-full bg-accent/80" />
              <div className="w-3 h-3 rounded-full bg-green-500/80" />
            </div>
            <div className="mx-auto w-64 h-6 bg-background rounded text-xs flex items-center justify-center text-muted-foreground font-mono">
              studyflow.app/dashboard
            </div>
          </div>
          <div className="aspect-[16/10] bg-sidebar flex p-4 gap-4">
            <div className="w-1/4 h-full bg-card rounded-xl border border-border p-4 hidden md:block">
              <div className="w-full h-8 bg-muted rounded mb-8" />
              <div className="space-y-4">
                <div className="w-3/4 h-4 bg-muted rounded" />
                <div className="w-1/2 h-4 bg-muted rounded" />
                <div className="w-2/3 h-4 bg-muted rounded" />
              </div>
            </div>
            <div className="flex-1 h-full bg-card rounded-xl border border-border p-8 flex flex-col gap-6">
              <div className="w-1/3 h-10 bg-muted rounded" />
              <div className="flex gap-4 h-32">
                <div className="flex-1 bg-primary/10 rounded-xl" />
                <div className="flex-1 bg-secondary/10 rounded-xl" />
                <div className="flex-1 bg-accent/10 rounded-xl" />
              </div>
              <div className="flex-1 bg-muted/30 rounded-xl" />
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-32 bg-muted/30 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-3xl md:text-5xl font-bold mb-6">Everything you need, nothing you don't.</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              We stripped away the clutter of enterprise project management tools to build exactly what students need.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-card p-8 rounded-2xl border border-border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-6">
                <CalendarDays className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Smart Timetable</h3>
              <p className="text-muted-foreground leading-relaxed">
                Map out your semester. Supports standard college schedules and complex A/B rotating high school weeks.
              </p>
            </div>
            <div className="bg-card p-8 rounded-2xl border border-border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center text-secondary mb-6">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">AI Auto-Scheduling</h3>
              <p className="text-muted-foreground leading-relaxed">
                Dump your syllabus tasks in. Our engine breaks them down and schedules study sessions around your classes.
              </p>
            </div>
            <div className="bg-card p-8 rounded-2xl border border-border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent mb-6">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Deep Focus Mode</h3>
              <p className="text-muted-foreground leading-relaxed">
                Built-in Pomodoro timers that block distracting sites. Track actual focused hours, not just time spent at the desk.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-6">
        <div className="max-w-4xl mx-auto bg-primary rounded-3xl p-12 md:p-20 text-center text-primary-foreground relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-secondary/40 to-transparent pointer-events-none" />
          <h2 className="text-3xl md:text-5xl font-bold mb-6 relative z-10">Stop surviving.<br />Start thriving.</h2>
          <p className="text-xl text-primary-foreground/80 mb-10 max-w-xl mx-auto relative z-10">
            Join thousands of students who have upgraded their academic workflow.
          </p>
          <Button size="lg" variant="secondary" className="text-lg h-14 px-10 relative z-10" onClick={() => setLocation('/auth')}>
            Create Your Command Center
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 font-bold text-lg text-foreground">
            <GraduationCap className="w-5 h-5" />
            StudyFlow
          </div>
          <div className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} StudyFlow Inc. Crafted for focus.
          </div>
        </div>
      </footer>
    </div>
  );
}
