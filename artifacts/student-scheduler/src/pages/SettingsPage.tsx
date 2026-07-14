import React, { useEffect } from 'react';
import { useGetProfile, useGetSettings, useUpdateProfile, useUpdateSettings } from '@workspace/api-client-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Loader2, Moon, Sun, Monitor } from 'lucide-react';
import { useTheme } from 'next-themes';

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  
  const { data: profile, isLoading: profileLoading } = useGetProfile();
  const { data: settings, isLoading: settingsLoading } = useGetSettings();
  
  const updateProfileMutation = useUpdateProfile();
  const updateSettingsMutation = useUpdateSettings();

  const profileForm = useForm({
    defaultValues: {
      name: '',
      institution: '',
      timezone: '',
    }
  });

  const settingsForm = useForm({
    defaultValues: {
      pomodoro_duration: 25,
      break_duration: 5,
      distraction_blocker_enabled: false,
      notifications_enabled: true
    }
  });

  // Populate forms when data loads
  useEffect(() => {
    if (profile) {
      profileForm.reset({
        name: profile.name || '',
        institution: profile.institution || '',
        timezone: profile.timezone || '',
      });
    }
  }, [profile, profileForm]);

  useEffect(() => {
    if (settings) {
      settingsForm.reset({
        pomodoro_duration: settings.pomodoro_duration,
        break_duration: settings.break_duration,
        distraction_blocker_enabled: settings.distraction_blocker_enabled || false,
        notifications_enabled: settings.notifications_enabled,
      });
      if (settings.theme && settings.theme !== theme) {
        setTheme(settings.theme);
      }
    }
  }, [settings, settingsForm, setTheme, theme]);

  const onProfileSubmit = async (data: any) => {
    try {
      await updateProfileMutation.mutateAsync({ data });
      toast.success('Profile updated');
    } catch (e: any) {
      toast.error(e.message || 'Failed to update profile');
    }
  };

  const onSettingsSubmit = async (data: any) => {
    try {
      await updateSettingsMutation.mutateAsync({ data });
      toast.success('Settings saved');
    } catch (e: any) {
      toast.error(e.message || 'Failed to save settings');
    }
  };

  const handleThemeChange = async (newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme);
    try {
      await updateSettingsMutation.mutateAsync({ data: { theme: newTheme } });
    } catch (e) {
      // Background save fail is ok
    }
  };

  if (profileLoading || settingsLoading) {
    return <div className="p-8 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in duration-500">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Settings</h1>
        <p className="text-muted-foreground">Manage your account and preferences.</p>
      </header>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="focus">Focus & Timer</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>Update your personal details.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-6 max-w-md">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" {...profileForm.register('name')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="institution">Institution</Label>
                  <Input id="institution" {...profileForm.register('institution')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Input id="timezone" readOnly className="bg-muted" {...profileForm.register('timezone')} />
                </div>
                <Button type="submit" disabled={updateProfileMutation.isPending}>
                  {updateProfileMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Save Profile
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="focus">
          <Card>
            <CardHeader>
              <CardTitle>Focus Mode Settings</CardTitle>
              <CardDescription>Configure your pomodoro timer and distraction blocking.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={settingsForm.handleSubmit(onSettingsSubmit)} className="space-y-6 max-w-md">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="pomo">Focus Duration (min)</Label>
                    <Input id="pomo" type="number" {...settingsForm.register('pomodoro_duration', { valueAsNumber: true })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="break">Break Duration (min)</Label>
                    <Input id="break" type="number" {...settingsForm.register('break_duration', { valueAsNumber: true })} />
                  </div>
                </div>
                
                <div className="flex items-center justify-between py-4 border-y border-border">
                  <div className="space-y-0.5">
                    <Label>Distraction Blocker</Label>
                    <p className="text-sm text-muted-foreground">Blocks distracting sites during focus mode.</p>
                  </div>
                  <Switch 
                    checked={settingsForm.watch('distraction_blocker_enabled')}
                    onCheckedChange={(val) => settingsForm.setValue('distraction_blocker_enabled', val, { shouldDirty: true })}
                  />
                </div>

                <div className="flex items-center justify-between py-4 border-b border-border">
                  <div className="space-y-0.5">
                    <Label>Notifications</Label>
                    <p className="text-sm text-muted-foreground">Reminders for upcoming sessions.</p>
                  </div>
                  <Switch 
                    checked={settingsForm.watch('notifications_enabled')}
                    onCheckedChange={(val) => settingsForm.setValue('notifications_enabled', val, { shouldDirty: true })}
                  />
                </div>

                <Button type="submit" disabled={updateSettingsMutation.isPending || !settingsForm.formState.isDirty}>
                  {updateSettingsMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Save Settings
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <CardTitle>Theme</CardTitle>
              <CardDescription>Select your preferred interface theme.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4 max-w-2xl">
                <button 
                  className={`flex flex-col items-center justify-center p-6 rounded-xl border-2 transition-all ${theme === 'light' ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/50'}`}
                  onClick={() => handleThemeChange('light')}
                >
                  <Sun className="w-8 h-8 mb-4" />
                  <span className="font-medium">Light</span>
                </button>
                <button 
                  className={`flex flex-col items-center justify-center p-6 rounded-xl border-2 transition-all ${theme === 'dark' ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/50'}`}
                  onClick={() => handleThemeChange('dark')}
                >
                  <Moon className="w-8 h-8 mb-4" />
                  <span className="font-medium">Dark</span>
                </button>
                <button 
                  className={`flex flex-col items-center justify-center p-6 rounded-xl border-2 transition-all ${theme === 'system' ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/50'}`}
                  onClick={() => handleThemeChange('system')}
                >
                  <Monitor className="w-8 h-8 mb-4" />
                  <span className="font-medium">System</span>
                </button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
