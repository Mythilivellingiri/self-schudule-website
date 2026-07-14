import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, GraduationCap, ArrowRight, ArrowLeft, Loader2, Plus, Trash2, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { 
  useSetRole, 
  useSetOnboardingProfile, 
  useCompleteOnboarding,
  useCreateCourse,
  useCreatePeriod,
  useUpdateTimetable
} from '@workspace/api-client-react';
import { toast } from 'sonner';

export function Onboarding() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const [role, setUserRole] = useState<'school' | 'college' | null>(null);

  const setRoleMutation = useSetRole();
  const setProfileMutation = useSetOnboardingProfile();
  const completeMutation = useCompleteOnboarding();
  const createCourseMutation = useCreateCourse();
  const updateTimetableMutation = useUpdateTimetable();
  const createPeriodMutation = useCreatePeriod();

  // Step 2 Form
  const profileSchema = z.object({
    name: z.string().min(2),
    institution: z.string().min(2),
    timezone: z.string().min(1),
  });
  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", institution: "", timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }
  });

  // Step 3 (College) Form State
  const [courses, setCourses] = useState([
    { title: '', professor: '', credits: 3, color: '#6d28d9' }
  ]);

  const handleRoleSelect = async (selectedRole: 'school' | 'college') => {
    setUserRole(selectedRole);
    try {
      await setRoleMutation.mutateAsync({ data: { role: selectedRole } });
      setStep(2);
    } catch (e: any) {
      toast.error(e.message || 'Failed to save role');
    }
  };

  const onProfileSubmit = async (data: z.infer<typeof profileSchema>) => {
    try {
      await setProfileMutation.mutateAsync({ data });
      setStep(3);
    } catch (e: any) {
      toast.error(e.message || 'Failed to save profile');
    }
  };

  const finishOnboarding = async () => {
    try {
      if (role === 'college') {
        // Save courses sequentially
        for (const course of courses) {
          if (course.title.trim()) {
            await createCourseMutation.mutateAsync({ 
              data: { 
                title: course.title, 
                professor: course.professor, 
                credits: course.credits,
                color: course.color
              } 
            });
          }
        }
      } else {
        // Setup default timetable for school
        await updateTimetableMutation.mutateAsync({
          data: { week_type: 'fixed', is_finalized: true }
        });
      }

      await completeMutation.mutateAsync(undefined);
      toast.success('Welcome to StudyFlow!');
      setLocation('/dashboard');
    } catch (e: any) {
      toast.error(e.message || 'Failed to complete onboarding');
    }
  };

  const isSaving = createCourseMutation.isPending || updateTimetableMutation.isPending || completeMutation.isPending;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center pt-20 px-6">
      <div className="w-full max-w-2xl">
        <div className="flex items-center gap-2 font-bold text-xl text-primary mb-12 justify-center">
          <GraduationCap className="w-6 h-6" /> StudyFlow
        </div>

        <div className="flex gap-2 mb-12">
          {[1, 2, 3].map(i => (
            <div key={i} className={`h-2 flex-1 rounded-full ${i <= step ? 'bg-primary' : 'bg-muted'}`} />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center space-y-4">
                <h1 className="text-3xl font-bold">Welcome. Where are you studying?</h1>
                <p className="text-muted-foreground text-lg">We'll customize your experience accordingly.</p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <Card 
                  className="cursor-pointer hover:border-primary hover:bg-primary/5 transition-all group"
                  onClick={() => handleRoleSelect('school')}
                >
                  <CardContent className="p-8 text-center space-y-4">
                    <div className="w-16 h-16 mx-auto bg-primary/10 text-primary rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                      <BookOpen className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold">K-12 School</h3>
                    <p className="text-muted-foreground text-sm">
                      Fixed periods, blocks, rotating A/B weeks.
                    </p>
                  </CardContent>
                </Card>

                <Card 
                  className="cursor-pointer hover:border-primary hover:bg-primary/5 transition-all group"
                  onClick={() => handleRoleSelect('college')}
                >
                  <CardContent className="p-8 text-center space-y-4">
                    <div className="w-16 h-16 mx-auto bg-primary/10 text-primary rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                      <GraduationCap className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold">College / University</h3>
                    <p className="text-muted-foreground text-sm">
                      Credit hours, specific lectures, variable days.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8 max-w-md mx-auto"
            >
              <div className="text-center space-y-4">
                <h1 className="text-3xl font-bold">Tell us about yourself</h1>
                <p className="text-muted-foreground">Basic info for your profile.</p>
              </div>

              <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Your Name</Label>
                  <Input id="name" {...profileForm.register('name')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="institution">Institution Name</Label>
                  <Input id="institution" placeholder="e.g. Stanford University" {...profileForm.register('institution')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Input id="timezone" readOnly className="bg-muted" {...profileForm.register('timezone')} />
                </div>

                <div className="flex gap-4 pt-4">
                  <Button type="button" variant="outline" onClick={() => setStep(1)} className="w-full">
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                  </Button>
                  <Button type="submit" className="w-full" disabled={setProfileMutation.isPending}>
                    {setProfileMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Continue'} 
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </form>
            </motion.div>
          )}

          {step === 3 && role === 'college' && (
            <motion.div
              key="step-3-college"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center space-y-4">
                <h1 className="text-3xl font-bold">Add your courses</h1>
                <p className="text-muted-foreground">You can always add more later.</p>
              </div>

              <div className="space-y-4">
                {courses.map((course, idx) => (
                  <Card key={idx} className="p-4">
                    <div className="grid grid-cols-12 gap-4 items-center">
                      <div className="col-span-5">
                        <Label className="text-xs mb-1 block">Course Title</Label>
                        <Input 
                          value={course.title} 
                          onChange={e => {
                            const newCourses = [...courses];
                            newCourses[idx].title = e.target.value;
                            setCourses(newCourses);
                          }}
                          placeholder="e.g. CS 101"
                        />
                      </div>
                      <div className="col-span-4">
                        <Label className="text-xs mb-1 block">Professor (Optional)</Label>
                        <Input 
                          value={course.professor} 
                          onChange={e => {
                            const newCourses = [...courses];
                            newCourses[idx].professor = e.target.value;
                            setCourses(newCourses);
                          }}
                          placeholder="Name"
                        />
                      </div>
                      <div className="col-span-2">
                        <Label className="text-xs mb-1 block">Credits</Label>
                        <Input 
                          type="number"
                          value={course.credits} 
                          onChange={e => {
                            const newCourses = [...courses];
                            newCourses[idx].credits = parseInt(e.target.value) || 0;
                            setCourses(newCourses);
                          }}
                        />
                      </div>
                      <div className="col-span-1 pt-5">
                        {courses.length > 1 && (
                          <Button variant="ghost" size="icon" className="text-destructive" onClick={() => {
                            setCourses(courses.filter((_, i) => i !== idx));
                          }}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              <Button variant="outline" className="w-full border-dashed" onClick={() => setCourses([...courses, { title: '', professor: '', credits: 3, color: '#2563eb' }])}>
                <Plus className="w-4 h-4 mr-2" /> Add Another Course
              </Button>

              <div className="flex gap-4 pt-8 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setStep(2)} className="w-full">
                  <ArrowLeft className="w-4 h-4 mr-2" /> Back
                </Button>
                <Button onClick={finishOnboarding} className="w-full" disabled={isSaving}>
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Launch StudyFlow'} 
                </Button>
              </div>
            </motion.div>
          )}

          {step === 3 && role === 'school' && (
            <motion.div
              key="step-3-school"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8 max-w-md mx-auto text-center"
            >
              <div className="w-20 h-20 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-6">
                <CalendarDays className="w-10 h-10" />
              </div>
              <h1 className="text-3xl font-bold">Set up your timetable</h1>
              <p className="text-muted-foreground text-lg leading-relaxed">
                We'll launch you into the dashboard where you can construct your weekly timetable block by block.
              </p>

              <div className="flex gap-4 pt-8">
                <Button type="button" variant="outline" onClick={() => setStep(2)} className="w-full">
                  <ArrowLeft className="w-4 h-4 mr-2" /> Back
                </Button>
                <Button onClick={finishOnboarding} className="w-full" disabled={isSaving}>
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Go to Timetable'} 
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
