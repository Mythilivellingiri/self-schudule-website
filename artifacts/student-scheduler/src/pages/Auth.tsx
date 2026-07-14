import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { GraduationCap, ArrowRight, Loader2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLogin, useRegister, useVerifyOtp, useResendOtp } from '@workspace/api-client-react';
import { toast } from 'sonner';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const otpSchema = z.object({
  otp: z.string().length(6, 'OTP must be exactly 6 digits'),
});

export function Auth() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<"login" | "register" | "verify">("login");
  const [registeredEmail, setRegisteredEmail] = useState("");

  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const verifyMutation = useVerifyOtp();
  const resendOtpMutation = useResendOtp();

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" }
  });

  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" }
  });

  const otpForm = useForm<z.infer<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: "" }
  });

  const onLoginSubmit = async (data: z.infer<typeof loginSchema>) => {
    try {
      const result = await loginMutation.mutateAsync({ data });
      localStorage.setItem('studyflow_token', result.token);
      toast.success('Welcome back!');
      if (!result.user.onboarding_complete) {
        setLocation('/onboarding');
      } else {
        setLocation('/dashboard');
      }
    } catch (error: any) {
      toast.error(error.message || 'Login failed. Please check your credentials.');
    }
  };

  const onRegisterSubmit = async (data: z.infer<typeof registerSchema>) => {
    try {
      await registerMutation.mutateAsync({ data });
      setRegisteredEmail(data.email);
      setActiveTab("verify");
      toast.success('Registration successful. Please check your email for the OTP.');
    } catch (error: any) {
      toast.error(error.message || 'Registration failed.');
    }
  };

  const onVerifySubmit = async (data: z.infer<typeof otpSchema>) => {
    try {
      const result = await verifyMutation.mutateAsync({ 
        data: { email: registeredEmail, otp: data.otp } 
      });
      localStorage.setItem('studyflow_token', result.token);
      toast.success('Email verified successfully!');
      setLocation('/onboarding');
    } catch (error: any) {
      toast.error(error.message || 'Verification failed. Invalid OTP.');
    }
  };

  const handleResendOtp = async () => {
    try {
      await resendOtpMutation.mutateAsync({ data: { email: registeredEmail } });
      toast.success('New OTP sent to your email.');
    } catch (error: any) {
      toast.error(error.message || 'Failed to resend OTP.');
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Left side - Branding */}
      <div className="hidden md:flex flex-1 bg-primary flex-col justify-center items-center text-primary-foreground p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1522202176988-66273c2fd55f?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80')] bg-cover bg-center mix-blend-overlay opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/80 to-transparent" />
        
        <div className="z-10 w-full max-w-md">
          <div className="flex items-center gap-3 font-bold text-3xl mb-8">
            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-primary shadow-lg">
              <GraduationCap className="w-8 h-8" />
            </div>
            StudyFlow
          </div>
          <h1 className="text-5xl font-bold leading-tight mb-6">
            Your academic command center.
          </h1>
          <p className="text-xl text-primary-foreground/80 leading-relaxed">
            Stop juggling fragmented to-do lists and unreadable syllabi. Focus deeply. Achieve more.
          </p>
        </div>
      </div>

      {/* Right side - Auth forms */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12 relative">
        <Button 
          variant="ghost" 
          className="absolute top-6 left-6 md:hidden" 
          onClick={() => setLocation('/')}
        >
          <GraduationCap className="w-5 h-5 mr-2" /> StudyFlow
        </Button>

        <div className="w-full max-w-md space-y-6">
          <AnimatePresence mode="wait">
            {activeTab !== 'verify' ? (
              <motion.div
                key="auth-tabs"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
                  <TabsList className="grid w-full grid-cols-2 mb-8 h-12">
                    <TabsTrigger value="login" className="text-sm">Log In</TabsTrigger>
                    <TabsTrigger value="register" className="text-sm">Create Account</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="login">
                    <Card className="border-0 shadow-none">
                      <CardHeader className="px-0 pt-0">
                        <CardTitle className="text-2xl font-bold">Welcome back</CardTitle>
                        <CardDescription>Enter your email and password to log in to your account</CardDescription>
                      </CardHeader>
                      <CardContent className="px-0">
                        <form id="login-form" onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="login-email">Email</Label>
                            <Input 
                              id="login-email" 
                              type="email" 
                              placeholder="you@university.edu" 
                              {...loginForm.register("email")}
                            />
                            {loginForm.formState.errors.email && (
                              <p className="text-sm text-destructive">{loginForm.formState.errors.email.message}</p>
                            )}
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <Label htmlFor="login-password">Password</Label>
                              <Button variant="link" className="px-0 h-auto font-normal text-xs text-muted-foreground">
                                Forgot password?
                              </Button>
                            </div>
                            <Input 
                              id="login-password" 
                              type="password" 
                              placeholder="••••••••" 
                              {...loginForm.register("password")}
                            />
                            {loginForm.formState.errors.password && (
                              <p className="text-sm text-destructive">{loginForm.formState.errors.password.message}</p>
                            )}
                          </div>
                        </form>
                      </CardContent>
                      <CardFooter className="px-0 pb-0">
                        <Button type="submit" form="login-form" className="w-full h-12 text-base" disabled={loginMutation.isPending}>
                          {loginMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Log In"}
                        </Button>
                      </CardFooter>
                    </Card>
                  </TabsContent>

                  <TabsContent value="register">
                    <Card className="border-0 shadow-none">
                      <CardHeader className="px-0 pt-0">
                        <CardTitle className="text-2xl font-bold">Get started</CardTitle>
                        <CardDescription>Create your account to start managing your studies</CardDescription>
                      </CardHeader>
                      <CardContent className="px-0">
                        <form id="register-form" onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="reg-name">Full Name</Label>
                            <Input 
                              id="reg-name" 
                              placeholder="Jordan Doe" 
                              {...registerForm.register("name")}
                            />
                            {registerForm.formState.errors.name && (
                              <p className="text-sm text-destructive">{registerForm.formState.errors.name.message}</p>
                            )}
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="reg-email">Email</Label>
                            <Input 
                              id="reg-email" 
                              type="email" 
                              placeholder="you@university.edu" 
                              {...registerForm.register("email")}
                            />
                            {registerForm.formState.errors.email && (
                              <p className="text-sm text-destructive">{registerForm.formState.errors.email.message}</p>
                            )}
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="reg-password">Password</Label>
                            <Input 
                              id="reg-password" 
                              type="password" 
                              placeholder="At least 8 characters" 
                              {...registerForm.register("password")}
                            />
                            {registerForm.formState.errors.password && (
                              <p className="text-sm text-destructive">{registerForm.formState.errors.password.message}</p>
                            )}
                          </div>
                        </form>
                      </CardContent>
                      <CardFooter className="px-0 pb-0 pt-4">
                        <Button type="submit" form="register-form" className="w-full h-12 text-base" disabled={registerMutation.isPending}>
                          {registerMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Create Account"}
                        </Button>
                      </CardFooter>
                    </Card>
                  </TabsContent>
                </Tabs>
              </motion.div>
            ) : (
              <motion.div
                key="verify-tab"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full"
              >
                <Card className="border-0 shadow-none">
                  <CardHeader className="px-0 pt-0 text-center">
                    <div className="mx-auto w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4">
                      <Mail className="w-8 h-8" />
                    </div>
                    <CardTitle className="text-2xl font-bold">Check your email</CardTitle>
                    <CardDescription className="text-base mt-2">
                      We sent a 6-digit code to <span className="font-semibold text-foreground">{registeredEmail}</span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="px-0">
                    <form id="verify-form" onSubmit={otpForm.handleSubmit(onVerifySubmit)} className="space-y-6">
                      <div className="space-y-2 flex flex-col items-center">
                        <Input 
                          id="verify-otp" 
                          placeholder="000000" 
                          className="text-center text-2xl tracking-[0.5em] h-16 w-full max-w-[240px] font-mono font-bold"
                          maxLength={6}
                          {...otpForm.register("otp")}
                        />
                        {otpForm.formState.errors.otp && (
                          <p className="text-sm text-destructive">{otpForm.formState.errors.otp.message}</p>
                        )}
                      </div>
                    </form>
                  </CardContent>
                  <CardFooter className="px-0 pb-0 flex flex-col gap-4">
                    <Button type="submit" form="verify-form" className="w-full h-12 text-base" disabled={verifyMutation.isPending}>
                      {verifyMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verify Email"}
                    </Button>
                    <div className="text-center text-sm text-muted-foreground w-full">
                      Didn't receive the code?{' '}
                      <button 
                        type="button"
                        onClick={handleResendOtp}
                        disabled={resendOtpMutation.isPending}
                        className="text-primary font-medium hover:underline disabled:opacity-50"
                      >
                        Resend
                      </button>
                    </div>
                    <Button variant="ghost" className="w-full" onClick={() => setActiveTab("register")}>
                      Use a different email
                    </Button>
                  </CardFooter>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
